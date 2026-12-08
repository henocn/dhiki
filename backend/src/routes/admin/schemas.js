import { z } from 'zod';

// Pagination commune des listes du back-office (page ≥ 1, parPage ≤ 100).
export const pagination = {
  page: z.coerce.number().int().min(1).optional().transform((v) => v ?? 1),
  parPage: z.coerce.number().int().min(1).max(100).optional().transform((v) => v ?? 20),
};

export const idEntier = z.object({ id: z.coerce.number().int().positive().max(2147483647) });
export const idUuid = z.object({ id: z.uuid() });

// Filtre de statut : une valeur parmi celles autorisées, avec une valeur par défaut.
export function filtreStatut(valeurs, defaut) {
  return z.enum(valeurs).optional().transform((v) => v ?? defaut);
}

// Champ texte facultatif : une chaîne vide devient null.
export function texteOuNull(max) {
  return z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
}

// Réponse paginée : { data, meta: { page, parPage, total } }.
export function envoyerPage(res, { items, total }, { page, parPage }) {
  res.json({ data: items, meta: { page, parPage, total } });
}
