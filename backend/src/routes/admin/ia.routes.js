import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { aPermission, PERMISSIONS } from '../../config/permissions.js';
import { validate } from '../../middlewares/validate.js';
import { assistantDisponible, brouillonReponse } from '../../services/assistant.service.js';
import { HttpError } from '../../utils/http-error.js';

const router = Router();

const limite = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Trop de brouillons demandés. Réessaie dans un moment.')),
});

const corps = z.object({
  type: z.enum(['publique', 'confidentielle']),
  question: z.string().trim().min(5).max(4000),
});

// Indique au back-office si le bouton « Proposer un brouillon » doit s'afficher.
router.get('/', (_req, res) => {
  res.json({ disponible: assistantDisponible() });
});

// Propose un premier jet de réponse, à relire et signer par un·e professionnel·le. Rien n'est enregistré.
router.post('/brouillon', limite, validate(corps), async (req, res) => {
  const { type, question } = req.valid.body;
  const permission = type === 'publique' ? PERMISSIONS.QUESTIONS_PUBLIQUES : PERMISSIONS.QUESTIONS_CONFIDENTIELLES;
  if (!aPermission(req.utilisateur.role, permission)) throw new HttpError(403, 'FORBIDDEN', 'Accès non autorisé pour ce rôle.');
  if (!assistantDisponible()) throw new HttpError(503, 'ASSISTANT_INDISPONIBLE', "L'assistant IA n'est pas configuré.");

  let brouillon;
  try {
    brouillon = await brouillonReponse({ question, type });
  } catch (erreur) {
    console.error('[ia] brouillon impossible :', erreur?.status ?? '', erreur?.name ?? 'erreur');
    throw new HttpError(502, 'ASSISTANT_ERREUR', "L'assistant n'a pas pu répondre. Réessaie dans un instant.");
  }
  if (!brouillon) throw new HttpError(422, 'ASSISTANT_REFUS', "L'assistant n'a pas proposé de brouillon pour cette question. Rédige la réponse directement.");

  const prioritaire = brouillon.startsWith('[À TRAITER EN PRIORITÉ]');
  res.json({ brouillon: brouillon.replace('[À TRAITER EN PRIORITÉ]', '').trim(), prioritaire });
});

export default router;
