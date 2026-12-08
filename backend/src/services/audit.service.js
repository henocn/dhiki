import { query } from '../db/pool.js';

// Écrit une ligne du journal d'audit (jamais de contenu confidentiel ni de texte libre dans details).
export async function journaliser(client, { utilisateurId, action, entite, entiteId = null, details = {} }) {
  const executeur = client ?? { query };
  await executeur.query(
    `INSERT INTO journal_audit (utilisateur_id, action, entite, entite_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [utilisateurId ?? null, action, entite, entiteId === null ? null : String(entiteId), details],
  );
}
