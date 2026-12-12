import { useCallback, useEffect, useState } from 'react';

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  // Erreur renvoyée par l'API, avec le statut HTTP et le code machine.
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Appelle l'API Dhiki et renvoie le champ data, ou lève une ApiError (cookie de compte inclus).
export async function api(path, { method = 'GET', body, signal, keepalive } = {}) {
  let response;
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-Requested-With'] = 'dhiki';
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      keepalive,
      credentials: 'include',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Connexion impossible au serveur.');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const e = payload?.error ?? {};
    throw new ApiError(response.status, e.code ?? 'HTTP_ERROR', e.message ?? 'Erreur inattendue.', e.details);
  }
  return payload?.data;
}

// Contenus publics déjà reçus pendant la visite : revenir sur une page les affiche tout de suite.
// Les données du compte (/compte/…) ne sont jamais gardées.
const memoire = new Map();
const gardable = (path) => !path.startsWith('/compte');

// Charge un contenu public à l'avance (survol d'un lien, temps mort), sans rien afficher.
export function precharger(path) {
  if (!gardable(path) || memoire.has(path)) return;
  api(path)
    .then((data) => memoire.set(path, data))
    .catch(() => {});
}

// Charge une ressource de l'API au montage (et quand path change) avec états de chargement et d'erreur.
// Si le contenu est déjà en mémoire, il s'affiche aussitôt puis se met à jour en silence.
export function useApi(path) {
  const [state, setState] = useState(() => {
    const connu = path ? memoire.get(path) : undefined;
    return { path, data: connu ?? null, error: null, loading: Boolean(path) && connu === undefined };
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    const connu = memoire.get(path);
    setState((s) => ({ path, data: connu ?? (s.path === path ? s.data : null), error: null, loading: connu === undefined }));
    api(path, { signal: controller.signal })
      .then((data) => {
        if (gardable(path)) memoire.set(path, data);
        setState({ path, data, error: null, loading: false });
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        // Hors ligne mais déjà vu : on garde ce qu'on a plutôt qu'un écran d'erreur.
        if (connu !== undefined) setState({ path, data: connu, error: null, loading: false });
        else setState({ path, data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [path, version]);

  // Relance la requête (bouton « Réessayer »).
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Tant que l'état ne correspond pas encore au chemin demandé, on répond avec la mémoire.
  if (state.path !== path) {
    const connu = path ? memoire.get(path) : undefined;
    return { data: connu ?? null, error: null, loading: Boolean(path) && connu === undefined, reload };
  }
  return { data: state.data, error: state.error, loading: state.loading, reload };
}
