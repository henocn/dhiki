import crypto from 'node:crypto';
import { query, withTransaction } from '../db/pool.js';
import { HttpError } from '../utils/http-error.js';
import { hacherMotDePasse, verifierMotDePasse } from '../utils/mot-de-passe.js';
import { journaliser } from './audit.service.js';
import { COLONNES_UTILISATEUR } from './admin/utilisateurs.service.js';

export const DUREE_SESSION_JOURS = 14;

let empreinteFactice;

// Calcule l'identifiant de session stocké en base (SHA-256 hexadécimal du jeton du cookie).
export function empreinteJeton(jeton) {
  return crypto.createHash('sha256').update(jeton).digest('hex');
}

// Renvoie une empreinte factice, calculée une seule fois, pour égaliser le temps de réponse des emails inconnus.
function obtenirEmpreinteFactice() {
  empreinteFactice ??= hacherMotDePasse(crypto.randomBytes(16).toString('hex'));
  return empreinteFactice;
}

// Vérifie les identifiants, ouvre une session et renvoie { jeton, utilisateur } ; erreur générique sinon.
export async function connecter({ email, motDePasse, userAgent }) {
  const { rows } = await query(
    `SELECT u.id, u.mot_de_passe_hash, u.actif FROM utilisateurs_backoffice u WHERE lower(u.email) = lower($1)`,
    [email],
  );
  const compte = rows[0];
  const valide = await verifierMotDePasse(motDePasse, compte?.mot_de_passe_hash ?? (await obtenirEmpreinteFactice()));
  if (!compte || !valide || !compte.actif) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email ou mot de passe incorrect.');
  }

  const jeton = crypto.randomBytes(32).toString('base64url');
  const utilisateur = await withTransaction(async (client) => {
    await client.query('DELETE FROM sessions_admin WHERE utilisateur_id = $1 AND expire_le <= now()', [compte.id]);
    await client.query(
      `INSERT INTO sessions_admin (id, utilisateur_id, expire_le, user_agent)
       VALUES ($1, $2, now() + make_interval(days => $3), $4)`,
      [empreinteJeton(jeton), compte.id, DUREE_SESSION_JOURS, userAgent ? userAgent.slice(0, 200) : null],
    );
    const maj = await client.query(
      `UPDATE utilisateurs_backoffice u SET derniere_connexion_le = now() WHERE u.id = $1 RETURNING ${COLONNES_UTILISATEUR}`,
      [compte.id],
    );
    await journaliser(client, { utilisateurId: compte.id, action: 'connexion', entite: 'session' });
    return maj.rows[0];
  });
  return { jeton, utilisateur };
}

// Retrouve la session valide d'un jeton et son utilisateur actif, ou null ; prolonge la session au plus une fois par heure.
export async function trouverSession(jeton) {
  const id = empreinteJeton(jeton);
  const { rows } = await query(
    `SELECT s.id AS "sessionId", ${COLONNES_UTILISATEUR}
     FROM sessions_admin s
     JOIN utilisateurs_backoffice u ON u.id = s.utilisateur_id
     WHERE s.id = $1 AND s.expire_le > now() AND u.actif`,
    [id],
  );
  if (!rows[0]) return null;
  const { sessionId, ...utilisateur } = rows[0];
  const prolongation = await query(
    `UPDATE sessions_admin
     SET derniere_activite_le = now(), expire_le = now() + make_interval(days => $2)
     WHERE id = $1 AND derniere_activite_le < now() - interval '1 hour'`,
    [id, DUREE_SESSION_JOURS],
  );
  return { sessionId, utilisateur, prolongee: prolongation.rowCount > 0 };
}

// Ferme une session (déconnexion) et la consigne dans le journal.
export async function deconnecter(sessionId, utilisateurId) {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM sessions_admin WHERE id = $1', [sessionId]);
    await journaliser(client, { utilisateurId, action: 'deconnexion', entite: 'session' });
  });
}

// Change le mot de passe après vérification de l'actuel et ferme les autres sessions de l'utilisateur.
export async function changerMotDePasse({ utilisateurId, sessionId, actuel, nouveau }) {
  const { rows } = await query('SELECT mot_de_passe_hash FROM utilisateurs_backoffice WHERE id = $1', [utilisateurId]);
  if (!rows[0] || !(await verifierMotDePasse(actuel, rows[0].mot_de_passe_hash))) {
    throw new HttpError(400, 'INVALID_PASSWORD', 'Le mot de passe actuel est incorrect.');
  }
  if (actuel === nouveau) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Le nouveau mot de passe doit être différent de l’actuel.', [
      { champ: 'nouveau', message: 'Le nouveau mot de passe doit être différent de l’actuel.' },
    ]);
  }
  const empreinte = await hacherMotDePasse(nouveau);
  return withTransaction(async (client) => {
    const maj = await client.query(
      `UPDATE utilisateurs_backoffice u SET mot_de_passe_hash = $2, mot_de_passe_a_changer = false
       WHERE u.id = $1 RETURNING ${COLONNES_UTILISATEUR}`,
      [utilisateurId, empreinte],
    );
    await client.query('DELETE FROM sessions_admin WHERE utilisateur_id = $1 AND id <> $2', [utilisateurId, sessionId]);
    await journaliser(client, { utilisateurId, action: 'changer_mot_de_passe', entite: 'utilisateur', entiteId: utilisateurId });
    return maj.rows[0];
  });
}
