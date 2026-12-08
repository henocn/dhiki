import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { changerStatutUrgence, listUrgences, STATUTS_FILTRE_URGENCES } from '../../services/admin/urgences.service.js';
import { envoyerPage, filtreStatut, idEntier, pagination } from './schemas.js';

const router = Router();

const listeQuery = z.object({ statut: filtreStatut(STATUTS_FILTRE_URGENCES, 'a_traiter'), ...pagination });
const statutBody = z.object({ statut: z.enum(['nouvelle', 'en_cours', 'traitee']) });

// Demandes d'aide de la fenêtre Urgence (coordonnées visibles uniquement ici).
router.get('/', validate(listeQuery, 'query'), async (req, res) => {
  envoyerPage(res, await listUrgences(req.valid.query), req.valid.query);
});

// Prise en charge ou clôture d'une demande d'aide.
router.patch('/:id', validate(idEntier, 'params'), validate(statutBody), async (req, res) => {
  res.json({ data: await changerStatutUrgence(req.valid.params.id, req.valid.body.statut, req.utilisateur.id) });
});

export default router;
