import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { permissionsDuRole } from '../../config/permissions.js';
import { effacerCookieSession, exigerConnexion, poserCookieSession } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { changerMotDePasse, connecter, deconnecter } from '../../services/auth.service.js';
import { HttpError } from '../../utils/http-error.js';

const router = Router();

const limiteConnexion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Trop de tentatives de connexion. Réessaie dans quelques minutes.')),
});

const connexionBody = z.object({
  email: z.string().trim().max(200).pipe(z.email()),
  motDePasse: z.string().min(1).max(200),
});

const motDePasseBody = z.object({
  actuel: z.string().min(1).max(200),
  nouveau: z.string().min(10, 'Le mot de passe doit contenir au moins 10 caractères.').max(200),
});

// Réponse commune : utilisateur public et permissions de son rôle.
function profil(utilisateur) {
  return { utilisateur, permissions: permissionsDuRole(utilisateur.role) };
}

// Connexion par email et mot de passe : pose le cookie de session httpOnly.
router.post('/connexion', limiteConnexion, validate(connexionBody), async (req, res) => {
  const { jeton, utilisateur } = await connecter({ ...req.valid.body, userAgent: req.get('User-Agent') });
  poserCookieSession(res, jeton);
  res.json({ data: profil(utilisateur) });
});

// Déconnexion : ferme la session en base et efface le cookie (sans erreur si déjà déconnecté).
router.post('/deconnexion', async (req, res) => {
  if (req.sessionId) await deconnecter(req.sessionId, req.utilisateur.id);
  effacerCookieSession(res);
  res.json({ data: { deconnecte: true } });
});

// Utilisateur connecté et ses permissions (401 sans session).
router.get('/moi', exigerConnexion, (req, res) => {
  res.json({ data: profil(req.utilisateur) });
});

// Changement de son propre mot de passe ; les autres sessions de l'utilisateur sont fermées.
router.post('/mot-de-passe', exigerConnexion, validate(motDePasseBody), async (req, res) => {
  const utilisateur = await changerMotDePasse({
    utilisateurId: req.utilisateur.id,
    sessionId: req.sessionId,
    ...req.valid.body,
  });
  res.json({ data: profil(utilisateur) });
});

export default router;
