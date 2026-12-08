import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import * as contacts from '../../services/admin/contacts-urgence.service.js';
import { idEntier, texteOuNull } from './schemas.js';

const router = Router();

const contactBody = z
  .object({
    codePays: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, 'Code pays ISO à 2 lettres attendu.')
      .transform((v) => v.toUpperCase())
      .optional()
      .transform((v) => v ?? 'TG'),
    ville: texteOuNull(80),
    nom: z.string().trim().min(2).max(120),
    description: texteOuNull(500),
    telephone: texteOuNull(25).refine((v) => v === null || /^\+?[0-9 ().-]{3,20}$/.test(v), 'Numéro de téléphone invalide.'),
    lien: texteOuNull(500).refine((v) => v === null || /^(https?:\/\/|tel:|mailto:)/i.test(v), 'Lien http(s), tel: ou mailto: attendu.'),
    verifie: z.boolean().optional().transform((v) => v ?? false),
    actif: z.boolean().optional().transform((v) => v ?? true),
    ordre: z.number().int().min(0).max(10000).optional().transform((v) => v ?? 0),
  })
  .refine((c) => c.telephone || c.lien, { message: 'Indique au moins un téléphone ou un lien.', path: ['telephone'] });

// Tous les contacts d'urgence.
router.get('/', async (_req, res) => {
  res.json({ data: await contacts.listContacts() });
});

// Ajout d'un contact d'urgence.
router.post('/', validate(contactBody), async (req, res) => {
  res.status(201).json({ data: await contacts.createContact(req.valid.body, req.utilisateur.id) });
});

// Remplacement complet d'un contact d'urgence.
router.put('/:id', validate(idEntier, 'params'), validate(contactBody), async (req, res) => {
  res.json({ data: await contacts.updateContact(req.valid.params.id, req.valid.body, req.utilisateur.id) });
});

// Suppression d'un contact d'urgence.
router.delete('/:id', validate(idEntier, 'params'), async (req, res) => {
  await contacts.supprimerContact(req.valid.params.id, req.utilisateur.id);
  res.json({ data: { supprime: true } });
});

export default router;
