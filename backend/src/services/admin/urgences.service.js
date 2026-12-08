import { query, withTransaction } from '../../db/pool.js';
import { notFound } from '../../utils/http-error.js';
import { journaliser } from '../audit.service.js';
import { limites } from './transitions.js';

const SELECT_URGENCE = `
  SELECT d.id::int AS id, d.type, d.prenom, d.proche_nom AS "procheNom", d.proche_lien AS "procheLien",
         d.proche_telephone AS "procheTelephone", d.message, d.consentement_le AS "consentementLe", d.statut,
         u.nom_affiche AS "traitePar", d.traite_le AS "traiteLe", d.cree_le AS "creeLe", d.expire_le AS "expireLe"
  FROM demandes_urgence d
  LEFT JOIN utilisateurs_backoffice u ON u.id = d.traite_par`;

const FILTRES = {
  a_traiter: ['nouvelle', 'en_cours'],
  nouvelle: ['nouvelle'],
  en_cours: ['en_cours'],
  traitee: ['traitee'],
  toutes: ['nouvelle', 'en_cours', 'traitee'],
};

export const STATUTS_FILTRE_URGENCES = Object.keys(FILTRES);

// Liste les demandes d'urgence non expirées d'un statut (à traiter : plus anciennes d'abord).
export async function listUrgences({ statut, page, parPage }) {
  const statuts = FILTRES[statut];
  const ordre = ['a_traiter', 'nouvelle', 'en_cours'].includes(statut) ? 'ASC' : 'DESC';
  const [liste, total] = await Promise.all([
    query(
      `${SELECT_URGENCE} WHERE d.statut = ANY($1::text[]) AND d.expire_le > now()
       ORDER BY d.cree_le ${ordre} LIMIT $2 OFFSET $3`,
      [statuts, ...limites({ page, parPage })],
    ),
    query('SELECT count(*)::int AS total FROM demandes_urgence WHERE statut = ANY($1::text[]) AND expire_le > now()', [
      statuts,
    ]),
  ]);
  return { items: liste.rows, total: total.rows[0].total };
}

// Change le statut d'une demande d'urgence et note qui la prend en charge.
export async function changerStatutUrgence(id, statut, utilisateurId) {
  return withTransaction(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE demandes_urgence SET statut = $2,
         traite_par = CASE WHEN $2 = 'nouvelle' THEN NULL ELSE $3::int END,
         traite_le = CASE WHEN $2 = 'nouvelle' THEN NULL ELSE now() END
       WHERE id = $1`,
      [id, statut, utilisateurId],
    );
    if (rowCount === 0) throw notFound('Demande introuvable.');
    await journaliser(client, { utilisateurId, action: 'changer_statut', entite: 'urgence', entiteId: id, details: { statut } });
    const { rows } = await client.query(`${SELECT_URGENCE} WHERE d.id = $1`, [id]);
    return rows[0];
  });
}
