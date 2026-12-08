import { HttpError, notFound } from '../../utils/http-error.js';

// Applique un UPDATE conditionné au statut courant ; 404 si la ligne n'existe pas, 409 si la transition est interdite.
export async function appliquerTransition(client, { table, id, statutsPermis, set, params }) {
  const { rowCount } = await client.query(
    `UPDATE ${table} SET ${set} WHERE id = $1 AND statut = ANY($2::text[])`,
    [id, statutsPermis, ...params],
  );
  if (rowCount > 0) return;
  const { rows } = await client.query(`SELECT statut FROM ${table} WHERE id = $1`, [id]);
  if (!rows[0]) throw notFound();
  throw new HttpError(409, 'INVALID_TRANSITION', `Action impossible depuis le statut « ${rows[0].statut} ».`, {
    statutActuel: rows[0].statut,
    statutsPermis,
  });
}

// Calcule LIMIT/OFFSET à partir d'une pagination { page, parPage }.
export function limites({ page, parPage }) {
  return [parPage, (page - 1) * parPage];
}
