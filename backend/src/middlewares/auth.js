import { env } from '../config/env.js';
import { aPermission } from '../config/permissions.js';
import { DUREE_SESSION_JOURS, trouverSession } from '../services/auth.service.js';
import { HttpError } from '../utils/http-error.js';

export const NOM_COOKIE = 'dhiki_admin';
const FORMAT_JETON = /^[A-Za-z0-9_-]{43}$/;

// Options communes du cookie de session (httpOnly, SameSite=Strict, Secure en production, limité à /api).
function optionsCookie() {
  return { httpOnly: true, sameSite: 'strict', secure: env.NODE_ENV === 'production', path: '/api' };
}

// Pose (ou renouvelle) le cookie de session pour 14 jours.
export function poserCookieSession(res, jeton) {
  res.cookie(NOM_COOKIE, jeton, { ...optionsCookie(), maxAge: DUREE_SESSION_JOURS * 24 * 60 * 60 * 1000 });
}

// Supprime le cookie de session côté navigateur.
export function effacerCookieSession(res) {
  res.clearCookie(NOM_COOKIE, optionsCookie());
}

// Lit la valeur d'un cookie dans l'en-tête Cookie, sans dépendance externe.
function lireCookie(req, nom) {
  for (const morceau of (req.headers.cookie ?? '').split(';')) {
    const index = morceau.indexOf('=');
    if (index > 0 && morceau.slice(0, index).trim() === nom) return morceau.slice(index + 1).trim();
  }
  return null;
}

// Charge la session du cookie si elle est valide (req.utilisateur, req.sessionId), sans bloquer la requête sinon.
export async function chargerSession(req, res, next) {
  const jeton = lireCookie(req, NOM_COOKIE);
  if (!jeton || !FORMAT_JETON.test(jeton)) return next();
  const session = await trouverSession(jeton);
  if (!session) {
    effacerCookieSession(res);
    return next();
  }
  req.utilisateur = session.utilisateur;
  req.sessionId = session.sessionId;
  req.jetonSession = jeton;
  if (session.prolongee) poserCookieSession(res, jeton);
  return next();
}

// Exige une session valide (401 sinon).
export function exigerConnexion(req, _res, next) {
  if (!req.utilisateur) return next(new HttpError(401, 'UNAUTHENTICATED', 'Connexion requise.'));
  return next();
}

// Bloque l'accès tant qu'un mot de passe temporaire n'a pas été remplacé.
export function exigerMotDePasseAJour(req, _res, next) {
  if (req.utilisateur?.motDePasseAChanger) {
    return next(new HttpError(403, 'PASSWORD_CHANGE_REQUIRED', 'Change ton mot de passe temporaire pour continuer.'));
  }
  return next();
}

// Exige que l'utilisateur connecté ait l'un des rôles donnés.
export function exigerRole(...roles) {
  return (req, _res, next) => {
    if (!req.utilisateur) return next(new HttpError(401, 'UNAUTHENTICATED', 'Connexion requise.'));
    if (!roles.includes(req.utilisateur.role)) return next(new HttpError(403, 'FORBIDDEN', 'Accès non autorisé pour ce rôle.'));
    return next();
  };
}

// Exige que le rôle de l'utilisateur connecté possède une permission (voir config/permissions.js).
export function exigerPermission(permission) {
  return (req, _res, next) => {
    if (!req.utilisateur) return next(new HttpError(401, 'UNAUTHENTICATED', 'Connexion requise.'));
    if (!aPermission(req.utilisateur.role, permission)) {
      return next(new HttpError(403, 'FORBIDDEN', 'Accès non autorisé pour ce rôle.'));
    }
    return next();
  };
}
