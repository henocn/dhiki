import { useSyncExternalStore } from 'react';

/*
 * Petits magasins de données gardées dans le navigateur (localStorage).
 * La météo, les écrits et les favoris sont recopiés dans le compte (voir compte.js).
 * Chaque magasin prévient les composants abonnés, dans l'onglet courant comme dans les autres onglets.
 */

const EVENEMENT = 'dhiki:local';
const caches = new Map();

// Lit et met en cache la valeur JSON d'une clé (la même référence tant que rien ne change).
function lire(cle, defaut) {
  let brut = null;
  try {
    brut = localStorage.getItem(cle);
  } catch {
    /* stockage indisponible (navigation privée stricte) */
  }
  const cache = caches.get(cle);
  if (cache && cache.brut === brut) return cache.valeur;
  let valeur = defaut;
  if (brut) {
    try {
      valeur = JSON.parse(brut);
    } catch {
      valeur = defaut;
    }
  }
  caches.set(cle, { brut, valeur });
  return valeur;
}

// Écrit une valeur et prévient les abonnés ; renvoie false si l'appareil refuse.
function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
    window.dispatchEvent(new Event(EVENEMENT));
    return true;
  } catch {
    return false;
  }
}

// Abonne un composant aux changements de stockage local.
function abonner(callback) {
  window.addEventListener(EVENEMENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(EVENEMENT, callback);
    window.removeEventListener('storage', callback);
  };
}

// Crée un magasin local typé : { utiliser(), lire(), modifier(fn) }.
export function creerMagasin(cle, defaut) {
  return {
    cle,
    lire: () => lire(cle, defaut),
    // Hook React : renvoie la valeur à jour.
    utiliser: () => useSyncExternalStore(abonner, () => lire(cle, defaut), () => defaut),
    // Applique une transformation à la valeur courante et l'enregistre.
    modifier: (fn) => ecrire(cle, fn(lire(cle, defaut))),
    vider: () => {
      try {
        localStorage.removeItem(cle);
        window.dispatchEvent(new Event(EVENEMENT));
      } catch {
        /* ignoré */
      }
    },
  };
}

/* Météo intérieure : une entrée par jour au maximum (la dernière du jour remplace la précédente). */
export const meteoLocale = creerMagasin('dhiki_meteo', []);

// Renvoie la date locale du jour au format AAAA-MM-JJ.
export function jourLocal(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Enregistre l'humeur du jour (et une intensité / des contextes facultatifs).
export function noterMeteo({ humeur, intensite = null, contextes = [] }) {
  const jour = jourLocal();
  return meteoLocale.modifier((liste) => [{ jour, humeur, intensite, contextes, date: new Date().toISOString() }, ...liste.filter((e) => e.jour !== jour)].slice(0, 400));
}

/* Favoris : articles et exercices gardés « pour plus tard ». */
export const favorisLocaux = creerMagasin('dhiki_favoris', []);

// Ajoute ou retire un favori ; renvoie le nouvel état (true = ajouté).
export function basculerFavori({ type, slug, titre }) {
  const existe = favorisLocaux.lire().some((f) => f.type === type && f.slug === slug);
  favorisLocaux.modifier((liste) => (existe ? liste.filter((f) => !(f.type === type && f.slug === slug)) : [{ type, slug, titre, date: new Date().toISOString() }, ...liste]));
  return !existe;
}

// Hook : indique si un contenu est en favori.
export function useEstFavori(type, slug) {
  return favorisLocaux.utiliser().some((f) => f.type === type && f.slug === slug);
}

/* Préférences d'affichage. */
export const preferencesLocales = creerMagasin('dhiki_preferences', { theme: null, tailleTexte: 1 });

// Efface toutes les données Dhiki de cet appareil.
export function toutEffacer() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('dhiki_'))
      .forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
    window.dispatchEvent(new Event(EVENEMENT));
  } catch {
    /* ignoré */
  }
}
