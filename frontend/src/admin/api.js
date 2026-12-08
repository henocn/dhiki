/*
 * Client HTTP du back-office : toujours le cookie de session, l'en-tête anti-CSRF et du JSON.
 * Les erreurs de session (401, mot de passe temporaire) sont diffusées à l'application,
 * qui renvoie vers l'écran de connexion ou de changement de mot de passe.
 */

const BASE_URL = `${(import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')}/admin`;

export class ApiError extends Error {
  // Erreur renvoyée par l'API, avec le statut HTTP, le code machine et les détails éventuels.
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const abonnes = new Set();

// Abonne une fonction aux erreurs de session ('deconnecte' | 'mot-de-passe') ; renvoie le désabonnement.
export function surErreurSession(callback) {
  abonnes.add(callback);
  return () => abonnes.delete(callback);
}

// Prévient l'application d'une erreur de session.
function diffuser(evenement) {
  abonnes.forEach((callback) => callback(evenement));
}

// Construit une query string en ignorant les valeurs vides.
export function query(params = {}) {
  const recherche = new URLSearchParams();
  Object.entries(params).forEach(([cle, valeur]) => {
    if (valeur !== undefined && valeur !== null && valeur !== '') recherche.set(cle, String(valeur));
  });
  const texte = recherche.toString();
  return texte ? `?${texte}` : '';
}

// Appelle l'API d'administration et renvoie la réponse JSON complète ({ data, meta } ou objet brut).
export async function requete(chemin, { method = 'GET', body, signal, keepalive } = {}) {
  let reponse;
  try {
    reponse = await fetch(`${BASE_URL}${chemin}`, {
      method,
      signal,
      keepalive,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'dhiki',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (erreur) {
    if (erreur.name === 'AbortError') throw erreur;
    throw new ApiError(0, 'NETWORK_ERROR', 'Impossible de joindre le serveur. Vérifie ta connexion, puis réessaie.');
  }

  const contenu = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    const e = contenu?.error ?? {};
    const erreur = new ApiError(reponse.status, e.code ?? 'HTTP_ERROR', e.message ?? 'Quelque chose n’a pas marché. Réessaie dans un instant.', e.details);
    const routeAuth = chemin.startsWith('/auth/');
    if (reponse.status === 401 && !routeAuth) diffuser('deconnecte');
    if (reponse.status === 403 && erreur.code === 'PASSWORD_CHANGE_REQUIRED') diffuser('mot-de-passe');
    throw erreur;
  }
  return contenu;
}

// Appelle l'API et renvoie directement le champ data (ou la réponse entière si elle n'en a pas, ex. /ia).
export async function adminApi(chemin, options) {
  const contenu = await requete(chemin, options);
  return contenu && typeof contenu === 'object' && Object.hasOwn(contenu, 'data') ? contenu.data : contenu;
}

// Raccourcis par méthode HTTP.
export const api = {
  get: (chemin, options) => adminApi(chemin, options),
  post: (chemin, body, options) => adminApi(chemin, { ...options, method: 'POST', body: body ?? {} }),
  put: (chemin, body) => adminApi(chemin, { method: 'PUT', body }),
  patch: (chemin, body) => adminApi(chemin, { method: 'PATCH', body }),
  delete: (chemin) => adminApi(chemin, { method: 'DELETE' }),
};

// Traduit une erreur d'API en phrase simple pour l'équipe.
export function messageErreur(erreur) {
  if (!erreur) return '';
  switch (erreur.code) {
    case 'NETWORK_ERROR':
      return 'Impossible de joindre le serveur. Vérifie ta connexion, puis réessaie.';
    case 'INVALID_TRANSITION':
      return 'Quelqu’un d’autre a sans doute déjà traité cet élément. La liste a été mise à jour.';
    case 'FORBIDDEN':
      return 'Ton compte n’a pas accès à cette action.';
    case 'NOT_FOUND':
      return 'Cet élément n’existe plus.';
    case 'TOO_MANY_REQUESTS':
      return 'Trop de demandes d’un coup. Attends quelques minutes avant de réessayer.';
    case 'PAYLOAD_TOO_LARGE':
      return 'Le texte est trop long pour être enregistré.';
    case 'VALIDATION_ERROR':
      if (Array.isArray(erreur.details) && erreur.details[0]?.message) return erreur.details[0].message;
      return 'Certaines informations ne sont pas valides.';
    case 'INTERNAL_ERROR':
      return 'Le serveur a rencontré un problème. Réessaie dans un instant.';
    default:
      return erreur.message || 'Quelque chose n’a pas marché. Réessaie dans un instant.';
  }
}

// Renvoie un objet { champ: message } à partir des détails d'une erreur de validation.
export function erreursParChamp(erreur) {
  if (!Array.isArray(erreur?.details)) return {};
  return Object.fromEntries(erreur.details.map((d) => [d.champ || '_', d.message]));
}
