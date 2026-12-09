import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { query, withTransaction } from '../db/pool.js';
import { verifierJetonGoogle } from '../utils/google.js';
import { HttpError } from '../utils/http-error.js';
import { hacherMotDePasse, verifierMotDePasse } from '../utils/mot-de-passe.js';
import { envoyerEmail } from './mail.service.js';

export const DUREE_SESSION_COMPTE_JOURS = 30;
const DUREE_LIEN_MINUTES = 60;
const COLONNES = 'c.id, c.email, c.pseudo';

let empreinteFactice;

// Empreinte SHA-256 d'un jeton (seule forme stockée en base).
function empreinte(jeton) {
  return crypto.createHash('sha256').update(jeton).digest('hex');
}

// Ouvre une session pour un compte et renvoie le jeton du cookie.
async function ouvrirSession(client, compteId) {
  const jeton = crypto.randomBytes(32).toString('base64url');
  await client.query('DELETE FROM sessions_comptes WHERE compte_id = $1 AND expire_le <= now()', [compteId]);
  await client.query(
    `INSERT INTO sessions_comptes (id, compte_id, expire_le) VALUES ($1, $2, now() + make_interval(days => $3))`,
    [empreinte(jeton), compteId, DUREE_SESSION_COMPTE_JOURS],
  );
  await client.query('UPDATE comptes SET derniere_connexion_le = now() WHERE id = $1', [compteId]);
  return jeton;
}

// Crée un compte avec e-mail, pseudo et mot de passe, puis ouvre une session.
export async function inscrire({ email, pseudo, motDePasse }) {
  const hash = await hacherMotDePasse(motDePasse);
  try {
    return await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO comptes AS c (email, pseudo, mot_de_passe_hash) VALUES ($1, $2, $3) RETURNING ${COLONNES}`,
        [email, pseudo, hash],
      );
      return { compte: rows[0], jeton: await ouvrirSession(client, rows[0].id) };
    });
  } catch (error) {
    if (error.code === '23505') {
      throw new HttpError(409, 'EMAIL_PRIS', 'Un compte existe déjà avec cet e-mail. Connecte-toi.', [{ champ: 'email', message: 'Un compte existe déjà avec cet e-mail.' }]);
    }
    throw error;
  }
}

// Connexion par e-mail et mot de passe ; message générique en cas d'échec.
export async function connecter({ email, motDePasse }) {
  const { rows } = await query(`SELECT ${COLONNES}, c.mot_de_passe_hash FROM comptes c WHERE lower(c.email) = lower($1)`, [email]);
  empreinteFactice ??= await hacherMotDePasse(crypto.randomBytes(16).toString('hex'));
  const { mot_de_passe_hash: hash, ...compte } = rows[0] ?? {};
  const valide = await verifierMotDePasse(motDePasse, hash ?? empreinteFactice);
  if (!rows[0] || !valide) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', rows[0] && !hash ? 'Ce compte utilise Google : touche « Continuer avec Google ».' : 'E-mail ou mot de passe incorrect.');
  }
  return withTransaction(async (client) => ({ compte, jeton: await ouvrirSession(client, compte.id) }));
}

// Connexion avec Google : retrouve le compte (par Google, sinon par e-mail) ou le crée.
export async function connecterGoogle(credential) {
  if (!env.GOOGLE_CLIENT_ID) throw new HttpError(503, 'GOOGLE_DESACTIVE', 'La connexion Google n’est pas disponible.');
  const { googleId, email, prenom } = await verifierJetonGoogle(credential, env.GOOGLE_CLIENT_ID);
  return withTransaction(async (client) => {
    let { rows } = await client.query(`SELECT ${COLONNES} FROM comptes c WHERE c.google_id = $1`, [googleId]);
    if (!rows[0]) {
      ({ rows } = await client.query(`UPDATE comptes c SET google_id = $1 WHERE lower(c.email) = lower($2) RETURNING ${COLONNES}`, [googleId, email]));
    }
    if (!rows[0]) {
      const pseudo = (prenom || email.split('@')[0]).slice(0, 40).padEnd(2, '·');
      ({ rows } = await client.query(`INSERT INTO comptes AS c (email, pseudo, google_id) VALUES ($1, $2, $3) RETURNING ${COLONNES}`, [email, pseudo, googleId]));
    }
    return { compte: rows[0], jeton: await ouvrirSession(client, rows[0].id) };
  });
}

// Retrouve la session valide d'un jeton et son compte ; prolonge la session au plus une fois par heure.
export async function trouverSessionCompte(jeton) {
  const id = empreinte(jeton);
  const { rows } = await query(
    `SELECT s.id AS "sessionId", ${COLONNES} FROM sessions_comptes s JOIN comptes c ON c.id = s.compte_id WHERE s.id = $1 AND s.expire_le > now()`,
    [id],
  );
  if (!rows[0]) return null;
  const { sessionId, ...compte } = rows[0];
  const prolongation = await query(
    `UPDATE sessions_comptes SET derniere_activite_le = now(), expire_le = now() + make_interval(days => $2)
     WHERE id = $1 AND derniere_activite_le < now() - interval '1 hour'`,
    [id, DUREE_SESSION_COMPTE_JOURS],
  );
  return { sessionId, compte, prolongee: prolongation.rowCount > 0 };
}

// Ferme une session.
export async function deconnecter(sessionId) {
  await query('DELETE FROM sessions_comptes WHERE id = $1', [sessionId]);
}

// Supprime le compte et tout ce qui s'y rattache (sessions, Mon espace, questions privées).
export async function supprimerCompte(compteId) {
  await query('DELETE FROM comptes WHERE id = $1', [compteId]);
}

// Envoie un lien pour choisir un nouveau mot de passe (sans dire si l'e-mail existe).
export async function demanderReinitialisation(email) {
  const { rows } = await query('SELECT id, email, pseudo FROM comptes WHERE lower(email) = lower($1)', [email]);
  if (!rows[0]) return;
  const jeton = crypto.randomBytes(32).toString('base64url');
  await query('DELETE FROM reinitialisations_comptes WHERE compte_id = $1', [rows[0].id]);
  await query(
    `INSERT INTO reinitialisations_comptes (id, compte_id, expire_le) VALUES ($1, $2, now() + make_interval(mins => $3))`,
    [empreinte(jeton), rows[0].id, DUREE_LIEN_MINUTES],
  );
  const lien = `${env.FRONTEND_ORIGIN.replace(/\/+$/, '')}/mot-de-passe?jeton=${jeton}`;
  await envoyerEmail({
    a: rows[0].email,
    sujet: 'Ton nouveau mot de passe Dhiki',
    texte: `Bonjour ${rows[0].pseudo},\n\nPour choisir un nouveau mot de passe, ouvre ce lien (valable 1 heure) :\n${lien}\n\nSi tu n'as rien demandé, ignore ce message.\n\nDhiki`,
    lienDev: lien,
  });
}

// Change le mot de passe avec un lien valide, ferme les autres sessions et en ouvre une nouvelle.
export async function reinitialiser({ jeton, motDePasse }) {
  const hash = await hacherMotDePasse(motDePasse);
  return withTransaction(async (client) => {
    const { rows } = await client.query('DELETE FROM reinitialisations_comptes WHERE id = $1 AND expire_le > now() RETURNING compte_id', [empreinte(jeton)]);
    if (!rows[0]) throw new HttpError(400, 'LIEN_EXPIRE', 'Ce lien n’est plus valable. Redemande un nouveau mot de passe.');
    const compteId = rows[0].compte_id;
    const maj = await client.query(`UPDATE comptes c SET mot_de_passe_hash = $2 WHERE c.id = $1 RETURNING ${COLONNES}`, [compteId, hash]);
    await client.query('DELETE FROM sessions_comptes WHERE compte_id = $1', [compteId]);
    return { compte: maj.rows[0], jeton: await ouvrirSession(client, compteId) };
  });
}

/* ───────────── Mon espace ───────────── */

// Renvoie la météo, les écrits et les favoris du compte.
export async function lireDonnees(compteId) {
  const { rows } = await query('SELECT cle, valeur FROM donnees_comptes WHERE compte_id = $1', [compteId]);
  const donnees = { meteo: [], ecrits: [], favoris: [] };
  for (const { cle, valeur } of rows) donnees[cle] = valeur;
  return donnees;
}

// Remplace une liste de Mon espace (météo, écrits ou favoris).
export async function ecrireDonnee(compteId, cle, valeur) {
  await query(
    `INSERT INTO donnees_comptes (compte_id, cle, valeur) VALUES ($1, $2, $3)
     ON CONFLICT (compte_id, cle) DO UPDATE SET valeur = EXCLUDED.valeur, modifie_le = now()`,
    [compteId, cle, JSON.stringify(valeur)],
  );
}
