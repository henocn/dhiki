import crypto from 'node:crypto';
import { HttpError } from './http-error.js';

const URL_CLES = 'https://www.googleapis.com/oauth2/v3/certs';
const EMETTEURS = new Set(['accounts.google.com', 'https://accounts.google.com']);

let cache = { cles: new Map(), expire: 0 };

// Charge les clés publiques de Google (mises en cache le temps indiqué par Google).
async function clesGoogle(forcer = false) {
  if (!forcer && Date.now() < cache.expire) return cache.cles;
  const reponse = await fetch(URL_CLES);
  if (!reponse.ok) throw new HttpError(502, 'GOOGLE_INDISPONIBLE', 'Google ne répond pas. Réessaie dans un instant.');
  const duree = Number(/max-age=(\d+)/.exec(reponse.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  const { keys } = await reponse.json();
  cache = { cles: new Map(keys.map((k) => [k.kid, crypto.createPublicKey({ key: k, format: 'jwk' })])), expire: Date.now() + duree * 1000 };
  return cache.cles;
}

// Lit une partie d'un JWT (base64url → objet), ou null.
function lirePartie(partie) {
  try {
    return JSON.parse(Buffer.from(partie, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

/*
 * Vérifie le jeton d'identité renvoyé par le bouton « Continuer avec Google » :
 * signature RS256 de Google, destinataire (notre client), émetteur, expiration et e-mail vérifié.
 * Renvoie { googleId, email, prenom }.
 */
export async function verifierJetonGoogle(jeton, clientId) {
  const refus = new HttpError(401, 'GOOGLE_INVALIDE', 'Connexion Google refusée. Réessaie.');
  const parties = String(jeton).split('.');
  if (parties.length !== 3) throw refus;
  const [entete, charge] = parties.slice(0, 2).map(lirePartie);
  if (!entete || !charge || entete.alg !== 'RS256') throw refus;

  let cle = (await clesGoogle()).get(entete.kid);
  if (!cle) cle = (await clesGoogle(true)).get(entete.kid);
  if (!cle) throw refus;

  const signatureValide = crypto.verify('RSA-SHA256', Buffer.from(`${parties[0]}.${parties[1]}`), cle, Buffer.from(parties[2], 'base64url'));
  const valide =
    signatureValide &&
    charge.aud === clientId &&
    EMETTEURS.has(charge.iss) &&
    Number(charge.exp) * 1000 > Date.now() &&
    charge.email_verified === true &&
    typeof charge.sub === 'string' &&
    typeof charge.email === 'string';
  if (!valide) throw refus;
  return { googleId: charge.sub, email: charge.email, prenom: typeof charge.given_name === 'string' ? charge.given_name : '' };
}
