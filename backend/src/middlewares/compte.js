import { env } from '../config/env.js';
import { DUREE_SESSION_COMPTE_JOURS, trouverSessionCompte } from '../services/comptes.service.js';
import { HttpError } from '../utils/http-error.js';

const NOM_COOKIE = 'dhiki_compte';
const FORMAT_JETON = /^[A-Za-z0-9_-]{43}$/;

// Options du cookie de session des comptes (httpOnly, SameSite=Strict, Secure en production, limité à /api).
function optionsCookie() {
  return { httpOnly: true, sameSite: 'strict', secure: env.NODE_ENV === 'production', path: '/api' };
}

// Pose (ou renouvelle) le cookie de session du compte.
export function poserCookieCompte(res, jeton) {
  res.cookie(NOM_COOKIE, jeton, { ...optionsCookie(), maxAge: DUREE_SESSION_COMPTE_JOURS * 24 * 60 * 60 * 1000 });
}

// Supprime le cookie de session du compte.
export function effacerCookieCompte(res) {
  res.clearCookie(NOM_COOKIE, optionsCookie());
}

// Lit la valeur d'un cookie dans l'en-tête Cookie.
function lireCookie(req, nom) {
  for (const morceau of (req.headers.cookie ?? '').split(';')) {
    const index = morceau.indexOf('=');
    if (index > 0 && morceau.slice(0, index).trim() === nom) return morceau.slice(index + 1).trim();
  }
  return null;
}

// Charge le compte de la session (req.compte, req.sessionCompte) sans bloquer la requête s'il n'y en a pas.
export async function chargerCompte(req, res, next) {
  const jeton = lireCookie(req, NOM_COOKIE);
  if (!jeton || !FORMAT_JETON.test(jeton)) return next();
  const session = await trouverSessionCompte(jeton);
  if (!session) {
    effacerCookieCompte(res);
    return next();
  }
  req.compte = session.compte;
  req.sessionCompte = session.sessionId;
  if (session.prolongee) poserCookieCompte(res, jeton);
  return next();
}

// Exige d'être connecté à un compte (401 sinon).
export function exigerCompte(req, _res, next) {
  if (!req.compte) return next(new HttpError(401, 'UNAUTHENTICATED', 'Connecte-toi pour continuer.'));
  return next();
}
