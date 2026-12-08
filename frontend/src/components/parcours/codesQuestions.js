import { creerMagasin } from '../../lib/local.js';

/*
 * Codes de suivi des questions confidentielles, gardés UNIQUEMENT sur l'appareil (si la personne le choisit).
 * Chaque entrée : { code, extrait, date, expireLe }. Rien n'est envoyé au serveur.
 */
export const codesLocaux = creerMagasin('dhiki_codes', []);

// Garde un code sur l'appareil (sans doublon) ; renvoie false si le stockage refuse.
export function garderCode({ code, extrait = '', expireLe = null }) {
  return codesLocaux.modifier((liste) => [{ code, extrait: extrait.slice(0, 90), date: new Date().toISOString(), expireLe }, ...liste.filter((c) => c.code !== code)].slice(0, 20));
}

// Retire un code de l'appareil.
export function oublierCode(code) {
  return codesLocaux.modifier((liste) => liste.filter((c) => c.code !== code));
}

// Remet un code retiré (geste « Annuler »).
export function restaurerCode(entree) {
  return codesLocaux.modifier((liste) => [entree, ...liste.filter((c) => c.code !== entree.code)]);
}
