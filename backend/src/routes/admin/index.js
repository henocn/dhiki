import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { PERMISSIONS } from '../../config/permissions.js';
import { chargerSession, exigerConnexion, exigerMotDePasseAJour, exigerPermission, exigerRole } from '../../middlewares/auth.js';
import { verifierCsrf } from '../../middlewares/csrf.js';
import authRoutes from './auth.routes.js';
import contactsUrgenceRoutes from './contacts-urgence.routes.js';
import contenusRoutes from './contenus.routes.js';
import iaRoutes from './ia.routes.js';
import questionsRoutes from './questions.routes.js';
import tableauDeBordRoutes from './tableau-de-bord.routes.js';
import temoignagesRoutes from './temoignages.routes.js';
import urgencesRoutes from './urgences.routes.js';
import utilisateursRoutes from './utilisateurs.routes.js';

const router = Router();

// Interdit la mise en cache des réponses du back-office (données nominatives ou confidentielles).
function pasDeCache(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

router.use(
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000, standardHeaders: 'draft-7', legacyHeaders: false }),
);
router.use(pasDeCache);
router.use(verifierCsrf);
router.use(chargerSession);

router.use('/auth', authRoutes);

router.use(exigerConnexion, exigerMotDePasseAJour);
router.use('/tableau-de-bord', tableauDeBordRoutes);
router.use('/questions', questionsRoutes);
router.use('/urgences', exigerPermission(PERMISSIONS.URGENCES), urgencesRoutes);
router.use('/temoignages', exigerPermission(PERMISSIONS.TEMOIGNAGES), temoignagesRoutes);
router.use('/', contenusRoutes);
router.use('/contacts-urgence', exigerPermission(PERMISSIONS.CONTACTS_URGENCE), contactsUrgenceRoutes);
router.use('/utilisateurs', exigerRole('admin'), utilisateursRoutes);
router.use('/ia', iaRoutes);

export default router;
