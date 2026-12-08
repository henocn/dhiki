import { Router } from 'express';
import { z } from 'zod';
import { PERMISSIONS } from '../../config/permissions.js';
import { exigerPermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as questions from '../../services/admin/questions.service.js';
import { envoyerPage, filtreStatut, idUuid, pagination } from './schemas.js';

const router = Router();

const reponse = z.string().trim().min(10, 'La réponse doit contenir au moins 10 caractères.').max(4000);

const listePubliquesQuery = z.object({
  statut: filtreStatut(questions.STATUTS_FILTRE_PUBLIQUES, 'en_attente'),
  ...pagination,
});

const listeConfidentiellesQuery = z.object({
  statut: filtreStatut(questions.STATUTS_FILTRE_CONFIDENTIELLES, 'a_traiter'),
  ...pagination,
});

const actionPubliqueBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('publier') }),
  z.object({ action: z.literal('rejeter') }),
  z.object({ action: z.literal('repondre'), reponse }),
  z.object({ action: z.literal('modifierReponse'), reponse }),
]);

const actionConfidentielleBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('repondre'), reponse }),
  z.object({ action: z.literal('attribuer'), utilisateurId: z.number().int().positive().nullable() }),
  z.object({ action: z.literal('clore') }),
]);

const publiques = exigerPermission(PERMISSIONS.QUESTIONS_PUBLIQUES);
const confidentielles = exigerPermission(PERMISSIONS.QUESTIONS_CONFIDENTIELLES);

// Questions publiques à modérer ou déjà traitées.
router.get('/publiques', publiques, validate(listePubliquesQuery, 'query'), async (req, res) => {
  envoyerPage(res, await questions.listQuestionsPubliques(req.valid.query), req.valid.query);
});

// Publication, rejet ou réponse à une question publique.
router.patch('/publiques/:id', publiques, validate(idUuid, 'params'), validate(actionPubliqueBody), async (req, res) => {
  res.json({ data: await questions.modifierQuestionPublique(req.valid.params.id, req.valid.body, req.utilisateur.id) });
});

// Questions confidentielles (contenu lisible uniquement par les professionnel·les et l'admin).
router.get('/confidentielles', confidentielles, validate(listeConfidentiellesQuery, 'query'), async (req, res) => {
  envoyerPage(res, await questions.listQuestionsConfidentielles(req.valid.query), req.valid.query);
});

// Réponse, attribution ou clôture d'une question confidentielle.
router.patch(
  '/confidentielles/:id',
  confidentielles,
  validate(idUuid, 'params'),
  validate(actionConfidentielleBody),
  async (req, res) => {
    res.json({
      data: await questions.modifierQuestionConfidentielle(req.valid.params.id, req.valid.body, req.utilisateur.id),
    });
  },
);

export default router;
