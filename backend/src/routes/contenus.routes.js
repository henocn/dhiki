import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import * as contenus from '../services/contenus.service.js';
import { HttpError, notFound } from '../utils/http-error.js';

const router = Router();

const paysQuery = z.object({
  pays: z.string().trim().length(2).toUpperCase().optional().transform((v) => v ?? 'TG'),
});

const articlesQuery = z.object({
  limit: z.coerce.number().int().min(1).max(24).optional().transform((v) => v ?? 6),
  tri: z.enum(['recents', 'populaires', 'vedette']).optional().transform((v) => v ?? 'recents'),
});

const rechercheQuery = z.object({
  q: z.string().trim().min(2, 'Au moins 2 caractères.').max(60),
});

// Limite par IP et par compteur (lectures / « utile ») pour éviter de gonfler les chiffres.
function limiteCompteur() {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Trop de requêtes. Réessaie plus tard.')),
  });
}

const limiteLecture = limiteCompteur();
const limiteUtile = limiteCompteur();

// Recherche dans les rubriques, articles et exercices publiés.
router.get('/recherche', validate(rechercheQuery, 'query'), async (req, res) => {
  res.json({ data: await contenus.rechercher(req.valid.query.q) });
});

// Liste des rubriques publiées.
router.get('/rubriques', async (_req, res) => {
  res.json({ data: await contenus.listRubriques() });
});

// Détail d'une rubrique : articles, exercices et témoignages.
router.get('/rubriques/:slug', async (req, res) => {
  const rubrique = await contenus.getRubrique(req.params.slug);
  if (!rubrique) throw notFound('Rubrique introuvable.');
  res.json({ data: rubrique });
});

// Articles publiés pour l'accueil (récents, populaires ou mis en avant).
router.get('/articles', validate(articlesQuery, 'query'), async (req, res) => {
  res.json({ data: await contenus.listArticles(req.valid.query) });
});

// Contenu complet d'un article publié.
router.get('/articles/:slug', async (req, res) => {
  const article = await contenus.getArticle(req.params.slug);
  if (!article) throw notFound('Article introuvable.');
  res.json({ data: article });
});

// Compte une lecture d'article.
router.post('/articles/:slug/lu', limiteLecture, async (req, res) => {
  const compteurs = await contenus.incrementerCompteurArticle(req.params.slug, 'lu');
  if (!compteurs) throw notFound('Article introuvable.');
  res.json({ data: compteurs });
});

// Compte un vote « Cet article m'a été utile ».
router.post('/articles/:slug/utile', limiteUtile, async (req, res) => {
  const compteurs = await contenus.incrementerCompteurArticle(req.params.slug, 'utile');
  if (!compteurs) throw notFound('Article introuvable.');
  res.json({ data: compteurs });
});

// Tous les exercices publiés.
router.get('/exercices', async (_req, res) => {
  res.json({ data: await contenus.listExercices() });
});

// Détail et configuration d'un exercice publié.
router.get('/exercices/:slug', async (req, res) => {
  const exercice = await contenus.getExercice(req.params.slug);
  if (!exercice) throw notFound('Exercice introuvable.');
  res.json({ data: exercice });
});

// Contacts d'urgence vérifiés pour un pays (Togo par défaut).
router.get('/urgence/contacts', validate(paysQuery, 'query'), async (req, res) => {
  res.json({ data: await contenus.listContactsUrgence(req.valid.query.pays) });
});

export default router;
