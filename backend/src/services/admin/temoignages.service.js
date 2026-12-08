import { query, withTransaction } from '../../db/pool.js';
import { notFound } from '../../utils/http-error.js';
import { journaliser } from '../audit.service.js';
import { appliquerTransition, limites } from './transitions.js';

const SELECT_TEMOIGNAGE = `
  SELECT t.id, json_build_object('slug', r.slug, 'nom', r.nom) AS rubrique, t.citation, t.auteur_libelle AS "auteurLibelle",
         t.origine, t.statut, t.consentement_donne_le AS "consentementDonneLe",
         t.consentement_verifie AS "consentementVerifie", t.cree_le AS "creeLe", t.modere_le AS "modereLe"
  FROM temoignages t
  JOIN rubriques r ON r.id = t.rubrique_id`;

const FILTRES = {
  brouillon: ['brouillon', 'relecture'],
  publie: ['publie'],
  archive: ['archive'],
  toutes: ['brouillon', 'relecture', 'publie', 'archive'],
};

export const STATUTS_FILTRE_TEMOIGNAGES = Object.keys(FILTRES);

// Liste les témoignages d'un statut (brouillons : plus anciens d'abord), avec le total.
export async function listTemoignages({ statut, page, parPage }) {
  const statuts = FILTRES[statut];
  const ordre = statut === 'brouillon' ? 'ASC' : 'DESC';
  const [liste, total] = await Promise.all([
    query(`${SELECT_TEMOIGNAGE} WHERE t.statut = ANY($1::text[]) ORDER BY t.cree_le ${ordre} LIMIT $2 OFFSET $3`, [
      statuts,
      ...limites({ page, parPage }),
    ]),
    query('SELECT count(*)::int AS total FROM temoignages WHERE statut = ANY($1::text[])', [statuts]),
  ]);
  return { items: liste.rows, total: total.rows[0].total };
}

// Publie, archive ou corrige un témoignage puis le renvoie à jour.
export async function modifierTemoignage(id, body, utilisateurId) {
  const actions = {
    publier: {
      statutsPermis: ['brouillon', 'relecture', 'archive'],
      set: `statut = 'publie', modere_par = $3, modere_le = now(),
            consentement_verifie = consentement_verifie OR origine = 'visiteur'`,
      params: [utilisateurId],
    },
    archiver: {
      statutsPermis: ['brouillon', 'relecture', 'publie'],
      set: "statut = 'archive', modere_par = $3, modere_le = now()",
      params: [utilisateurId],
    },
    modifier: {
      statutsPermis: ['brouillon', 'relecture', 'publie', 'archive'],
      set: 'citation = COALESCE($3, citation), auteur_libelle = COALESCE($4, auteur_libelle)',
      params: [body.citation ?? null, body.auteurLibelle ?? null],
    },
  };
  return withTransaction(async (client) => {
    await appliquerTransition(client, { table: 'temoignages', id, ...actions[body.action] });
    const { rows } = await client.query(`${SELECT_TEMOIGNAGE} WHERE t.id = $1`, [id]);
    await journaliser(client, {
      utilisateurId,
      action: body.action,
      entite: 'temoignage',
      entiteId: id,
      details: { statut: rows[0].statut },
    });
    return rows[0];
  });
}

// Supprime définitivement un témoignage.
export async function supprimerTemoignage(id, utilisateurId) {
  await withTransaction(async (client) => {
    const { rowCount } = await client.query('DELETE FROM temoignages WHERE id = $1', [id]);
    if (rowCount === 0) throw notFound('Témoignage introuvable.');
    await journaliser(client, { utilisateurId, action: 'supprimer', entite: 'temoignage', entiteId: id });
  });
}
