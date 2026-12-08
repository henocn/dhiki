import { query, withTransaction } from '../../db/pool.js';
import { HttpError, notFound } from '../../utils/http-error.js';
import { genererMotDePasseTemporaire, hacherMotDePasse } from '../../utils/mot-de-passe.js';
import { journaliser } from '../audit.service.js';

// Forme publique d'un utilisateur du back-office (alias de table attendu : u).
export const COLONNES_UTILISATEUR = `u.id, u.email, u.nom_affiche AS nom, u.titre_professionnel AS titre, u.role, u.actif,
  u.mot_de_passe_a_changer AS "motDePasseAChanger", u.derniere_connexion_le AS "derniereConnexionLe"`;

// Convertit une violation d'unicité de l'email en erreur 409 lisible.
function erreurEmail(error) {
  if (error?.code === '23505') return new HttpError(409, 'EMAIL_TAKEN', 'Un compte utilise déjà cet email.');
  return error;
}

// Liste tous les comptes du back-office.
export async function listUtilisateurs() {
  const { rows } = await query(
    `SELECT ${COLONNES_UTILISATEUR}, u.cree_le AS "creeLe" FROM utilisateurs_backoffice u ORDER BY u.actif DESC, u.nom_affiche`,
  );
  return rows;
}

// Crée un compte avec un mot de passe temporaire renvoyé une seule fois.
export async function createUtilisateur({ email, nom, titre, role }, auteurId) {
  const motDePasseTemporaire = genererMotDePasseTemporaire();
  const empreinte = await hacherMotDePasse(motDePasseTemporaire);
  try {
    const utilisateur = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO utilisateurs_backoffice AS u (email, nom_affiche, titre_professionnel, role, mot_de_passe_hash, mot_de_passe_a_changer)
         VALUES ($1, $2, $3, $4, $5, true)
         RETURNING ${COLONNES_UTILISATEUR}, u.cree_le AS "creeLe"`,
        [email, nom, titre ?? null, role, empreinte],
      );
      await journaliser(client, { utilisateurId: auteurId, action: 'creer', entite: 'utilisateur', entiteId: rows[0].id, details: { role } });
      return rows[0];
    });
    return { utilisateur, motDePasseTemporaire };
  } catch (error) {
    throw erreurEmail(error);
  }
}

// Modifie nom, titre, rôle ou activation ; un admin ne peut ni se désactiver ni se rétrograder.
export async function updateUtilisateur(id, champs, auteur) {
  if (id === auteur.id && (champs.actif === false || (champs.role && champs.role !== auteur.role))) {
    throw new HttpError(400, 'SELF_ACTION_FORBIDDEN', 'Tu ne peux pas désactiver ton propre compte ni changer ton propre rôle.');
  }
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE utilisateurs_backoffice u SET
         nom_affiche = COALESCE($2, nom_affiche),
         titre_professionnel = CASE WHEN $3::boolean THEN $4 ELSE titre_professionnel END,
         role = COALESCE($5, role),
         actif = COALESCE($6, actif)
       WHERE u.id = $1
       RETURNING ${COLONNES_UTILISATEUR}, u.cree_le AS "creeLe"`,
      [id, champs.nom ?? null, champs.titre !== undefined, champs.titre ?? null, champs.role ?? null, champs.actif ?? null],
    );
    if (!rows[0]) throw notFound('Utilisateur introuvable.');
    if (champs.actif === false) await client.query('DELETE FROM sessions_admin WHERE utilisateur_id = $1', [id]);
    const details = Object.fromEntries(['role', 'actif'].filter((k) => champs[k] !== undefined).map((k) => [k, champs[k]]));
    await journaliser(client, { utilisateurId: auteur.id, action: 'modifier', entite: 'utilisateur', entiteId: id, details });
    return rows[0];
  });
}

// Génère un nouveau mot de passe temporaire, ferme les sessions du compte et le renvoie une seule fois.
export async function reinitialiserMotDePasse(id, auteurId) {
  if (id === auteurId) {
    throw new HttpError(400, 'SELF_ACTION_FORBIDDEN', 'Utilise « Changer mon mot de passe » pour ton propre compte.');
  }
  const motDePasseTemporaire = genererMotDePasseTemporaire();
  const empreinte = await hacherMotDePasse(motDePasseTemporaire);
  const utilisateur = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE utilisateurs_backoffice u SET mot_de_passe_hash = $2, mot_de_passe_a_changer = true
       WHERE u.id = $1 RETURNING ${COLONNES_UTILISATEUR}, u.cree_le AS "creeLe"`,
      [id, empreinte],
    );
    if (!rows[0]) throw notFound('Utilisateur introuvable.');
    await client.query('DELETE FROM sessions_admin WHERE utilisateur_id = $1', [id]);
    await journaliser(client, { utilisateurId: auteurId, action: 'reinitialiser_mot_de_passe', entite: 'utilisateur', entiteId: id });
    return rows[0];
  });
  return { utilisateur, motDePasseTemporaire };
}
