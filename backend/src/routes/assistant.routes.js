import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { assistantDisponible, detecterRisque, repondre, sansTirets } from '../services/assistant.service.js';
import { difyDisponible, repondreDify } from '../services/dify.service.js';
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
  // Identifiants de conversation Dify (renvoyés au premier échange), ignorés sans Dify.
  conversationId: z.string().trim().max(100).optional(),
  personne: z.string().trim().regex(/^dhiki-[0-9a-f-]{36}$/).optional(),
  messages: z
    .array(message)
    .min(1)
    .max(30)
    .refine((liste) => liste[0].role === 'user' && liste[liste.length - 1].role === 'user', 'La conversation doit commencer et finir par un message de la personne.')
    .refine((liste) => liste.every((m, i) => i === 0 || m.role !== liste[i - 1].role), 'Les messages doivent alterner.'),
});

// Indique au site si l'assistant est disponible (sinon le site passe en mode guidé).
router.get('/', (_req, res) => {
  res.json({ data: { disponible: difyDisponible() || assistantDisponible() } });
});

/*
 * Conversation en streaming (Server-Sent Events). Événements :
 * { type: 'risque', niveau } puis { type: 'texte', texte }… puis { type: 'fin', refus, conversationId, personne } ou { type: 'erreur', message }.
 * Avec Dify (DIFY_API_KEY), seul le dernier message part chez Dify, qui garde l'historique de la conversation.
 * Sinon, la conversation entière part chez Claude (ANTHROPIC_API_KEY).
 * Rien n'est conservé : ni la conversation, ni son contenu dans les journaux.
 */
router.post('/', limite, validate(corps), async (req, res) => {
  if (!difyDisponible() && !assistantDisponible()) throw new HttpError(503, 'ASSISTANT_INDISPONIBLE', 'L’assistant n’est pas encore activé.');

  const { messages, conversationId, personne } = req.valid.body;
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
    if (difyDisponible()) {
      const dernier = messages[messages.length - 1].content;
      // Les tirets longs sont remplacés au fil de l'eau ; un remplacement complet (modération Dify) repart de zéro côté site.
      const surTexte = (texte, options) => envoyer({ type: 'texte', texte: sansTirets(texte), ...(options?.remplace ? { remplace: true } : {}) });
      const qui = personne || `dhiki-${crypto.randomUUID()}`;
      let resultat;
      try {
        resultat = await repondreDify({ message: dernier, conversationId, personne: qui, risque, signal: controleur.signal, surTexte });
      } catch (error) {
        // Conversation oubliée par Dify : on repart d'une conversation neuve avec le même message.
        if (!error.conversationPerdue) throw error;
        resultat = await repondreDify({ message: dernier, personne: qui, risque, signal: controleur.signal, surTexte });
      }
      envoyer({ type: 'fin', refus: false, conversationId: resultat.conversationId, personne: qui });
    } else {
      const { refus } = await repondre({ messages, risque, signal: controleur.signal, surTexte: (texte) => envoyer({ type: 'texte', texte }) });
      envoyer({ type: 'fin', refus });
    }
  } catch (error) {
    if (!controleur.signal.aborted) {
      console.error('Assistant : échec de la réponse :', error?.status ?? '', error?.name ?? 'Erreur');
      envoyer({ type: 'erreur', message: 'Je n’arrive pas à répondre pour le moment. Réessaie dans un instant.' });
    }
  }
  res.end();
});

export default router;
