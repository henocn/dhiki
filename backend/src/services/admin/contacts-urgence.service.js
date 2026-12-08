import { query, withTransaction } from '../../db/pool.js';
import { notFound } from '../../utils/http-error.js';
import { journaliser } from '../audit.service.js';

const COLONNES_CONTACT = `id, code_pays AS "codePays", ville, nom, description, telephone, lien, verifie, verifie_le AS "verifieLe",
  actif, ordre, cree_le AS "creeLe", modifie_le AS "modifieLe"`;

// Ordonne les valeurs d'un contact dans l'ordre des colonnes SQL ($2 à $10).
function valeurs(c) {
  return [c.codePays, c.ville ?? null, c.nom, c.description ?? null, c.telephone ?? null, c.lien ?? null, c.verifie, c.actif, c.ordre];
}

// Liste tous les contacts d'urgence (vérifiés ou non, actifs ou non).
export async function listContacts() {
  const { rows } = await query(`SELECT ${COLONNES_CONTACT} FROM contacts_urgence ORDER BY code_pays, ordre, nom`);
  return rows;
}

// Crée un contact d'urgence ; verifie=true horodate la vérification.
export async function createContact(contact, utilisateurId) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO contacts_urgence (code_pays, ville, nom, description, telephone, lien, verifie, actif, ordre, verifie_le)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CASE WHEN $7 THEN now() END)
       RETURNING ${COLONNES_CONTACT}`,
      valeurs(contact),
    );
    await journaliser(client, { utilisateurId, action: 'creer', entite: 'contact_urgence', entiteId: rows[0].id, details: { verifie: contact.verifie } });
    return rows[0];
  });
}

// Remplace un contact d'urgence ; la date de vérification est conservée tant qu'il reste vérifié.
export async function updateContact(id, contact, utilisateurId) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE contacts_urgence SET code_pays = $2, ville = $3, nom = $4, description = $5, telephone = $6, lien = $7,
         verifie = $8, actif = $9, ordre = $10, verifie_le = CASE WHEN $8 THEN COALESCE(verifie_le, now()) END
       WHERE id = $1
       RETURNING ${COLONNES_CONTACT}`,
      [id, ...valeurs(contact)],
    );
    if (!rows[0]) throw notFound('Contact introuvable.');
    await journaliser(client, { utilisateurId, action: 'modifier', entite: 'contact_urgence', entiteId: id, details: { verifie: contact.verifie, actif: contact.actif } });
    return rows[0];
  });
}

// Supprime définitivement un contact d'urgence.
export async function supprimerContact(id, utilisateurId) {
  await withTransaction(async (client) => {
    const { rowCount } = await client.query('DELETE FROM contacts_urgence WHERE id = $1', [id]);
    if (rowCount === 0) throw notFound('Contact introuvable.');
    await journaliser(client, { utilisateurId, action: 'supprimer', entite: 'contact_urgence', entiteId: id });
  });
}
