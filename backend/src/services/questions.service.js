import crypto from 'node:crypto';
import { query } from '../db/pool.js';

// Calcule l'empreinte stockée en base d'un code de suivi, indépendamment des tirets et de la casse.
function hashCodeSuivi(code) {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

// Liste les questions publiques validées par la modération, les plus récentes d'abord.
export async function listQuestionsPubliques({ page, parPage }) {
  const { rows } = await query(
    `SELECT id, contenu, pseudo, statut, reponse, repondu_le AS "reponduLe", cree_le AS "creeLe"
     FROM questions_publiques
     WHERE statut IN ('publiee', 'repondue')
     ORDER BY cree_le DESC
     LIMIT $1 OFFSET $2`,
    [parPage, (page - 1) * parPage],
  );
  return rows;
}

// Enregistre une question publique en attente de modération.
export async function createQuestionPublique({ contenu, pseudo }) {
  const { rows } = await query(
    `INSERT INTO questions_publiques (contenu, pseudo)
     VALUES ($1, $2)
     RETURNING id, statut, cree_le AS "creeLe"`,
    [contenu, pseudo ?? null],
  );
  return rows[0];
}

const COLONNES_PRIVEES = `id, contenu, statut, reponse, repondu_le AS "reponduLe", cree_le AS "creeLe", expire_le AS "expireLe"`;

// Enregistre une question confidentielle rattachée au compte.
export async function createQuestionCompte(compteId, contenu) {
  const { rows } = await query(
    `INSERT INTO questions_confidentielles (contenu, compte_id) VALUES ($1, $2) RETURNING ${COLONNES_PRIVEES}`,
    [contenu, compteId],
  );
  return rows[0];
}

// Liste les questions confidentielles du compte, les plus récentes d'abord.
export async function listQuestionsCompte(compteId) {
  const { rows } = await query(
    `SELECT ${COLONNES_PRIVEES} FROM questions_confidentielles WHERE compte_id = $1 AND expire_le > now() ORDER BY cree_le DESC`,
    [compteId],
  );
  return rows;
}

// Rattache au compte les questions envoyées avant les comptes (codes gardés sur le téléphone).
export async function rattacherCodes(compteId, codes) {
  const { rowCount } = await query(
    `UPDATE questions_confidentielles SET compte_id = $1 WHERE compte_id IS NULL AND expire_le > now() AND code_suivi_hash = ANY($2)`,
    [compteId, codes.map(hashCodeSuivi)],
  );
  return rowCount;
}
