import { Router } from 'express';
import { getTableauDeBord } from '../../services/admin/tableau-de-bord.service.js';

const router = Router();

// Tableau de bord filtré selon le rôle (compteurs non autorisés à null).
router.get('/', async (req, res) => {
  res.json({ data: await getTableauDeBord(req.utilisateur.role) });
});

export default router;
