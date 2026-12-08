import { query, withTransaction } from '../../db/pool.js';
import { HttpError } from '../../utils/http-error.js';
import { aPermission, PERMISSIONS } from '../../config/permissions.js';
import { journaliser } from '../audit.service.js';
import { appliquerTransition, limites } from './transitions.js';

const SELECT_PUBLIQUE = `
  SELECT q.id, q.contenu, q.pseudo, q.statut, q.reponse, q.cree_le AS "creeLe", q.repondu_le AS "reponduLe",
         u.nom_affiche AS "reponduPar"
  FROM questions_publiques q
  LEFT JOIN utilisateurs_backoffice u ON u.id = q.repondu_par`;

const SELECT_CONFIDENTIELLE = `
  SELECT q.id, q.contenu, q.statut, q.reponse, q.cree_le AS "creeLe", q.repondu_le AS "reponduLe", q.expire_le AS "expireLe",
         q.attribuee_a AS "attribueeAId", a.nom_affiche AS "attribueeA", r.nom_affiche AS "reponduPar",
         floor(extract(epoch FROM (COALESCE(q.repondu_le, now()) - q.cree_le)) / 3600)::int AS "heuresAttente"
  FROM questions_confidentielles q
  LEFT JOIN utilisateurs_backoffice a ON a.id = q.attribuee_a
  LEFT JOIN utilisateurs_backoffice r ON r.id = q.repondu_par`;

const FILTRES_PUBLIQUES = {
  en_attente: ['en_attente'],
  publiee: ['publiee'],
  repondue: ['repondue'],
  rejetee: ['rejetee'],
  toutes: ['en_attente', 'publiee', 'repondue', 'rejetee'],
};

const FILTRES_CONFIDENTIELLES = {
  a_traiter: ['en_attente', 'attribuee'],
  en_attente: ['en_attente'],
  attribuee: ['attribuee'],
  repondue: ['repondue'],
  close: ['close'],
  toutes: ['en_attente', 'attribuee', 'repondue', 'close'],
};

const FILES_D_ATTENTE = new Set(['en_attente', 'attribuee', 'a_traiter']);

export const STATUTS_FILTRE_PUBLIQUES = Object.keys(FILTRES_PUBLIQUES);
export const STATUTS_FILTRE_CONFIDENTIELLES = Object.keys(FILTRES_CONFIDENTIELLES);

// Liste les questions publiques d'un statut (file d'attente : plus anciennes d'abord), avec le total.
export async function listQuestionsPubliques({ statut, page, parPage }) {
  const statuts = FILTRES_PUBLIQUES[statut];
  const ordre = statut === 'en_attente' ? 'ASC' : 'DESC';
  const [liste, total] = await Promise.all([
    query(`${SELECT_PUBLIQUE} WHERE q.statut = ANY($1::text[]) ORDER BY q.cree_le ${ordre} LIMIT $2 OFFSET $3`, [
      statuts,
      ...limites({ page, parPage }),
    ]),
    query('SELECT count(*)::int AS total FROM questions_publiques WHERE statut = ANY($1::text[])', [statuts]),
  ]);
  return { items: liste.rows, total: total.rows[0].total };
}

// Modère ou répond à une question publique selon l'action demandée, puis renvoie la question à jour.
export async function modifierQuestionPublique(id, body, utilisateurId) {
  const actions = {
    publier: {
      statutsPermis: ['en_attente', 'rejetee'],
      set: "statut = 'publiee', modere_par = $3, modere_le = now()",
      params: [utilisateurId],
    },
    rejeter: {
      statutsPermis: ['en_attente', 'publiee', 'repondue'],
      set: "statut = 'rejetee', modere_par = $3, modere_le = now()",
      params: [utilisateurId],
    },
    repondre: {
      statutsPermis: ['en_attente', 'publiee', 'rejetee'],
      set: `statut = 'repondue', reponse = $4, repondu_par = $3, repondu_le = now(),
            modere_par = COALESCE(modere_par, $3), modere_le = COALESCE(modere_le, now())`,
      params: [utilisateurId, body.reponse],
    },
    modifierReponse: { statutsPermis: ['repondue'], set: 'reponse = $3', params: [body.reponse] },
  };
  return withTransaction(async (client) => {
    await appliquerTransition(client, { table: 'questions_publiques', id, ...actions[body.action] });
    const { rows } = await client.query(`${SELECT_PUBLIQUE} WHERE q.id = $1`, [id]);
    await journaliser(client, {
      utilisateurId,
      action: body.action === 'modifierReponse' ? 'modifier_reponse' : body.action,
      entite: 'question_publique',
      entiteId: id,
      details: { statut: rows[0].statut },
    });
    return rows[0];
  });
}

// Liste les questions confidentielles non expirées d'un statut (file d'attente : plus anciennes d'abord).
export async function listQuestionsConfidentielles({ statut, page, parPage }) {
  const statuts = FILTRES_CONFIDENTIELLES[statut];
  const ordre = FILES_D_ATTENTE.has(statut) ? 'ASC' : 'DESC';
  const [liste, total] = await Promise.all([
    query(
      `${SELECT_CONFIDENTIELLE} WHERE q.statut = ANY($1::text[]) AND q.expire_le > now()
       ORDER BY q.cree_le ${ordre} LIMIT $2 OFFSET $3`,
      [statuts, ...limites({ page, parPage })],
    ),
    query(
      'SELECT count(*)::int AS total FROM questions_confidentielles WHERE statut = ANY($1::text[]) AND expire_le > now()',
      [statuts],
    ),
  ]);
  return { items: liste.rows, total: total.rows[0].total };
}

// Vérifie qu'un utilisateur peut recevoir une question confidentielle (actif et autorisé).
async function verifierDestinataire(client, utilisateurId) {
  const { rows } = await client.query('SELECT role, actif FROM utilisateurs_backoffice WHERE id = $1', [utilisateurId]);
  if (!rows[0] || !rows[0].actif || !aPermission(rows[0].role, PERMISSIONS.QUESTIONS_CONFIDENTIELLES)) {
    throw new HttpError(400, 'INVALID_ASSIGNEE', 'Cette personne ne peut pas recevoir de question confidentielle.');
  }
}

// Répond, attribue ou clôt une question confidentielle, puis la renvoie à jour (aucun contenu dans l'audit).
export async function modifierQuestionConfidentielle(id, body, utilisateurId) {
  return withTransaction(async (client) => {
    let transition;
    if (body.action === 'repondre') {
      transition = {
        statutsPermis: ['en_attente', 'attribuee', 'repondue'],
        set: "statut = 'repondue', reponse = $4, repondu_par = $3, repondu_le = now()",
        params: [utilisateurId, body.reponse],
      };
    } else if (body.action === 'attribuer') {
      if (body.utilisateurId !== null) await verifierDestinataire(client, body.utilisateurId);
      transition = {
        statutsPermis: ['en_attente', 'attribuee'],
        set: "attribuee_a = $3::int, statut = CASE WHEN $3::int IS NULL THEN 'en_attente' ELSE 'attribuee' END",
        params: [body.utilisateurId],
      };
    } else {
      transition = { statutsPermis: ['en_attente', 'attribuee', 'repondue'], set: "statut = 'close'", params: [] };
    }
    await appliquerTransition(client, { table: 'questions_confidentielles', id, ...transition });
    const { rows } = await client.query(`${SELECT_CONFIDENTIELLE} WHERE q.id = $1`, [id]);
    const details = { statut: rows[0].statut };
    if (body.action === 'attribuer') details.attribueeA = body.utilisateurId;
    await journaliser(client, { utilisateurId, action: body.action, entite: 'question_confidentielle', entiteId: id, details });
    return rows[0];
  });
}
