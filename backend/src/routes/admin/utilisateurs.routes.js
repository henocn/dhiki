import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../../config/permissions.js';
import { validate } from '../../middlewares/validate.js';
import * as utilisateurs from '../../services/admin/utilisateurs.service.js';
import { idEntier, texteOuNull } from './schemas.js';

const router = Router();

const creationBody = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  nom: z.string().trim().min(2).max(80),
  titre: texteOuNull(80),
  role: z.enum(ROLES),
});

const modificationBody = z
  .object({
    nom: z.string().trim().min(2).max(80).optional(),
    titre: z.string().trim().max(80).nullable().optional().transform((v) => (v === '' ? null : v)),
    role: z.enum(ROLES).optional(),
    actif: z.boolean().optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), { message: 'Aucun champ à modifier.' });

// Comptes du back-office.
router.get('/', async (_req, res) => {
  res.json({ data: await utilisateurs.listUtilisateurs() });
});

// Création d'un compte : le mot de passe temporaire n'est renvoyé qu'ici, une seule fois.
router.post('/', validate(creationBody), async (req, res) => {
  res.status(201).json({ data: await utilisateurs.createUtilisateur(req.valid.body, req.utilisateur.id) });
});

// Modification du nom, du titre, du rôle ou de l'activation d'un compte.
router.patch('/:id', validate(idEntier, 'params'), validate(modificationBody), async (req, res) => {
  res.json({ data: await utilisateurs.updateUtilisateur(req.valid.params.id, req.valid.body, req.utilisateur) });
});

// Réinitialisation du mot de passe d'un autre compte (nouveau mot de passe temporaire renvoyé une seule fois).
router.post('/:id/reinitialiser', validate(idEntier, 'params'), async (req, res) => {
  res.json({ data: await utilisateurs.reinitialiserMotDePasse(req.valid.params.id, req.utilisateur.id) });
});

export default router;
