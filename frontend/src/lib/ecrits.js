import { creerMagasin } from './local.js';

export const MAX_ECRITS = 50;

// Journaux, lettres et notes de la personne (synchronisés avec son compte).
export const ecritsLocaux = creerMagasin('dhiki_ecrits', []);

// Renvoie la liste à jour des écrits pour un composant React.
export function useEcrits() {
  return ecritsLocaux.utiliser();
}

// Indique si la limite est atteinte (le prochain enregistrement supprimera le plus ancien).
export function limiteAtteinte() {
  return ecritsLocaux.lire().length >= MAX_ECRITS;
}

// Enregistre un écrit en tête de liste ; renvoie false si le stockage a échoué.
export function sauvegarderEcrit(label, contenu) {
  return ecritsLocaux.modifier((liste) => [{ id: crypto.randomUUID(), label, contenu, date: new Date().toISOString() }, ...liste].slice(0, MAX_ECRITS));
}

// Supprime définitivement un écrit.
export function supprimerEcrit(id) {
  ecritsLocaux.modifier((liste) => liste.filter((e) => e.id !== id));
}
