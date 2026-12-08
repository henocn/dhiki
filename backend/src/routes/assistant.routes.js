import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { assistantDisponible, detecterRisque, repondre } from '../services/assistant.service.js';
import { HttpError } from '../utils/http-error.js';

const router = Router();

const limite = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new HttpError(429, 'TOO_MANY_REQUESTS', 'On a beaucoup discuté ! Fais une petite pause et reviens dans quelques minutes.')),
});

const message = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(2000),
});

const corps = z.object({
  messages: z
    .array(message)
    .min(1)
    .max(30)
    .refine((liste) => liste[0].role === 'user' && liste[liste.length - 1].role === 'user', 'La conversation doit commencer et finir par un message de la personne.')
    .refine((liste) => liste.every((m, i) => i === 0 || m.role !== liste[i - 1].role), 'Les messages doivent alterner.'),
});

// Indique au site si l'assistant est disponible (sinon le site passe en mode guidé).
router.get('/', (_req, res) => {
  res.json({ data: { disponible: assistantDisponible() } });
});

/*
 * Conversation en streaming (Server-Sent Events). Événements :
 * { type: 'risque', niveau } puis { type: 'texte', texte }… puis { type: 'fin', refus } ou { type: 'erreur', message }.
 * Rien n'est conservé : ni la conversation, ni son contenu dans les journaux.
 */
router.post('/', limite, validate(corps), async (req, res) => {
  if (!assistantDisponible()) throw new HttpError(503, 'ASSISTANT_INDISPONIBLE', 'L’assistant n’est pas encore activé.');

  const { messages } = req.valid.body;
  const risque = detecterRisque(messages);
  const controleur = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controleur.abort();
  });

  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  // Envoie un événement SSE.
  const envoyer = (donnees) => res.write(`data: ${JSON.stringify(donnees)}\n\n`);

  if (risque) envoyer({ type: 'risque', niveau: risque });
  try {
    const { refus } = await repondre({ messages, risque, signal: controleur.signal, surTexte: (texte) => envoyer({ type: 'texte', texte }) });
    envoyer({ type: 'fin', refus });
  } catch (error) {
    if (!controleur.signal.aborted) {
      console.error('Assistant : échec de la réponse :', error?.status ?? '', error?.name ?? 'Erreur');
      envoyer({ type: 'erreur', message: 'Je n’arrive pas à répondre pour le moment. Réessaie dans un instant.' });
    }
  }
  res.end();
});

export default router;
