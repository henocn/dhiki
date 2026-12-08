import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import * as temoignages from '../../services/admin/temoignages.service.js';
import { envoyerPage, filtreStatut, idEntier, pagination } from './schemas.js';

const router = Router();

const listeQuery = z.object({ statut: filtreStatut(temoignages.STATUTS_FILTRE_TEMOIGNAGES, 'brouillon'), ...pagination });

const actionBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('publier') }),
  z.object({ action: z.literal('archiver') }),
  z
    .object({
      action: z.literal('modifier'),
      citation: z.string().trim().min(20, 'Le témoignage doit contenir au moins 20 caractères.').max(1200).optional(),
      auteurLibelle: z.string().trim().min(2).max(80).optional(),
    })
    .refine((b) => b.citation !== undefined || b.auteurLibelle !== undefined, {
      message: 'Indique au moins citation ou auteurLibelle.',
    }),
]);

// Témoignages par statut (brouillons = file de modération).
router.get('/', validate(listeQuery, 'query'), async (req, res) => {
  envoyerPage(res, await temoignages.listTemoignages(req.valid.query), req.valid.query);
});

// Publication, archivage ou correction d'un témoignage.
router.patch('/:id', validate(idEntier, 'params'), validate(actionBody), async (req, res) => {
  res.json({ data: await temoignages.modifierTemoignage(req.valid.params.id, req.valid.body, req.utilisateur.id) });
});

// Suppression définitive d'un témoignage.
router.delete('/:id', validate(idEntier, 'params'), async (req, res) => {
  await temoignages.supprimerTemoignage(req.valid.params.id, req.utilisateur.id);
  res.json({ data: { supprime: true } });
});

export default router;
