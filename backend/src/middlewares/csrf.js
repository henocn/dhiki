import { HttpError } from '../utils/http-error.js';

const METHODES_SURES = new Set(['GET', 'HEAD', 'OPTIONS']);

// Exige l'en-tête X-Requested-With: dhiki sur toute requête modifiante (un formulaire tiers ne peut pas l'ajouter).
export function verifierCsrf(req, _res, next) {
  if (METHODES_SURES.has(req.method) || req.get('X-Requested-With') === 'dhiki') return next();
  return next(new HttpError(403, 'CSRF', 'En-tête X-Requested-With manquant ou invalide.'));
}
