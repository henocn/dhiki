import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { chargerCompte, effacerCookieCompte, exigerCompte, poserCookieCompte } from '../middlewares/compte.js';
import { verifierCsrf } from '../middlewares/csrf.js';
import { validate } from '../middlewares/validate.js';
import * as comptes from '../services/comptes.service.js';
import * as questions from '../services/questions.service.js';
import { HttpError } from '../utils/http-error.js';
import { contenu, limiteEnvoi } from './questions.routes.js';

const router = Router();

// Limite les tentatives d'inscription, de connexion et de mot de passe oublié.
const limiteAcces = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) => next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Trop de tentatives. Réessaie dans quelques minutes.')),
});

const email = z.string().trim().max(254).pipe(z.email('Cet e-mail ne semble pas valide.'));
const motDePasse = z.string().min(8, 'Le mot de passe doit faire au moins 8 caractères.').max(200);

const inscriptionBody = z.object({
  pseudo: z.string().trim().min(2, 'Ton pseudo doit faire au moins 2 caractères.').max(40),
  email,
  motDePasse,
});
const connexionBody = z.object({ email, motDePasse: z.string().min(1, 'Entre ton mot de passe.').max(200) });
const googleBody = z.object({ credential: z.string().min(20).max(5000) });
const oubliBody = z.object({ email });
const nouveauBody = z.object({ jeton: z.string().regex(/^[A-Za-z0-9_-]{43}$/), motDePasse });

const date = z.string().max(40);
const SCHEMAS_DONNEES = {
  meteo: z
    .array(
      z.object({
        jour: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        humeur: z.string().max(30),
        intensite: z.number().int().min(0).max(10).nullable().optional(),
        contextes: z.array(z.string().max(40)).max(20).optional(),
        date,
      }),
    )
    .max(400),
  ecrits: z.array(z.object({ id: z.string().max(64), label: z.string().max(80), contenu: z.string().max(20000), date })).max(50),
  favoris: z.array(z.object({ type: z.enum(['article', 'exercice']), slug: z.string().max(160), titre: z.string().max(300).nullable().optional(), date })).max(300),
};
const codesBody = z.object({ codes: z.array(z.string().trim().min(16).max(32)).max(20) });

// Interdit la mise en cache (données personnelles).
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.use(verifierCsrf);
router.use(chargerCompte);

// Connecte la personne (cookie) et renvoie son compte.
function connecte(res, { compte, jeton }, statut = 200) {
  poserCookieCompte(res, jeton);
  res.status(statut).json({ data: { compte } });
}

// Compte connecté (ou null) et réglage du bouton Google.
router.get('/session', (req, res) => {
  res.json({ data: { compte: req.compte ?? null, google: env.GOOGLE_CLIENT_ID ?? null } });
});

router.post('/inscription', limiteAcces, validate(inscriptionBody), async (req, res) => connecte(res, await comptes.inscrire(req.valid.body), 201));
router.post('/connexion', limiteAcces, validate(connexionBody), async (req, res) => connecte(res, await comptes.connecter(req.valid.body)));
router.post('/google', limiteAcces, validate(googleBody), async (req, res) => connecte(res, await comptes.connecterGoogle(req.valid.body.credential)));

router.post('/deconnexion', async (req, res) => {
  if (req.sessionCompte) await comptes.deconnecter(req.sessionCompte);
  effacerCookieCompte(res);
  res.json({ data: { deconnecte: true } });
});

// Mot de passe oublié : la réponse est la même, que l'e-mail existe ou non.
router.post('/mot-de-passe/oubli', limiteAcces, validate(oubliBody), async (req, res) => {
  await comptes.demanderReinitialisation(req.valid.body.email);
  res.json({ data: { envoye: true } });
});
router.post('/mot-de-passe/nouveau', limiteAcces, validate(nouveauBody), async (req, res) => connecte(res, await comptes.reinitialiser(req.valid.body)));

router.use(exigerCompte);

router.delete('/', async (req, res) => {
  await comptes.supprimerCompte(req.compte.id);
  effacerCookieCompte(res);
  res.json({ data: { supprime: true } });
});

// Mon espace : météo, écrits et favoris.
router.get('/donnees', async (req, res) => {
  res.json({ data: await comptes.lireDonnees(req.compte.id) });
});
router.put('/donnees/:cle', async (req, res) => {
  const schema = SCHEMAS_DONNEES[req.params.cle];
  if (!schema) throw new HttpError(404, 'NOT_FOUND', 'Donnée inconnue.');
  const resultat = schema.safeParse(req.body?.valeur);
  if (!resultat.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Données invalides.');
  await comptes.ecrireDonnee(req.compte.id, req.params.cle, resultat.data);
  res.json({ data: { enregistre: true } });
});

// Questions privées du compte.
router.get('/questions', async (req, res) => {
  res.json({ data: await questions.listQuestionsCompte(req.compte.id) });
});
router.post('/questions', limiteEnvoi, validate(z.object({ contenu })), async (req, res) => {
  res.status(201).json({ data: await questions.createQuestionCompte(req.compte.id, req.valid.body.contenu) });
});
router.post('/questions/rattacher', validate(codesBody), async (req, res) => {
  res.json({ data: { rattachees: await questions.rattacherCodes(req.compte.id, req.valid.body.codes) } });
});

export default router;
