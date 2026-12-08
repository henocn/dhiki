import { Router } from 'express';
import { z } from 'zod';
import { PERMISSIONS } from '../../config/permissions.js';
import { exigerPermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as contenus from '../../services/admin/contenus.service.js';
import { envoyerPage, filtreStatut, idEntier, pagination } from './schemas.js';

const router = Router();

const listeQuery = z.object({
  statut: filtreStatut(contenus.STATUTS_FILTRE_ARTICLES, 'actifs'),
  rubrique: z.string().trim().min(1).max(60).optional(),
  q: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v ? v : undefined)),
  ...pagination,
});

const articleBody = z.object({
  titre: z.string().trim().min(3, 'Le titre doit contenir au moins 3 caractères.').max(160),
  rubrique: z.string().trim().min(1).max(60),
  corpsHtml: z.string().min(1, 'Le contenu de l’article est vide.').max(200000),
  description: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((v) => (v ? v : undefined)),
  statut: z.enum(['brouillon', 'relecture', 'publie']).optional(),
  enVedette: z.boolean().optional(),
});

const patchBody = z
  .object({ statut: z.enum(['brouillon', 'relecture', 'publie', 'archive']).optional(), enVedette: z.boolean().optional() })
  .refine((b) => b.statut !== undefined || b.enVedette !== undefined, { message: 'Indique statut ou enVedette.' });

const articles = exigerPermission(PERMISSIONS.ARTICLES);

// Rubriques (tous statuts) avec compteurs, pour les listes déroulantes et filtres.
router.get('/rubriques', exigerPermission(PERMISSIONS.RUBRIQUES), async (_req, res) => {
  res.json({ data: await contenus.listRubriquesAdmin() });
});

// Liste des articles sans le corps.
router.get('/articles', articles, validate(listeQuery, 'query'), async (req, res) => {
  envoyerPage(res, await contenus.listArticlesAdmin(req.valid.query), req.valid.query);
});

// Article complet pour l'éditeur.
router.get('/articles/:id', articles, validate(idEntier, 'params'), async (req, res) => {
  res.json({ data: await contenus.getArticleAdmin(req.valid.params.id) });
});

// Création d'un article (HTML nettoyé côté serveur).
router.post('/articles', articles, validate(articleBody), async (req, res) => {
  res.status(201).json({ data: await contenus.createArticle(req.valid.body, req.utilisateur.id) });
});

// Remplacement complet d'un article.
router.put('/articles/:id', articles, validate(idEntier, 'params'), validate(articleBody), async (req, res) => {
  res.json({ data: await contenus.updateArticle(req.valid.params.id, req.valid.body, req.utilisateur.id) });
});

// Publication / dépublication rapide ou mise en avant.
router.patch('/articles/:id', articles, validate(idEntier, 'params'), validate(patchBody), async (req, res) => {
  res.json({ data: await contenus.patchArticle(req.valid.params.id, req.valid.body, req.utilisateur.id) });
});

// Archivage d'un article (pas de suppression physique).
router.delete('/articles/:id', articles, validate(idEntier, 'params'), async (req, res) => {
  res.json({ data: await contenus.archiverArticle(req.valid.params.id, req.utilisateur.id) });
});

export default router;
