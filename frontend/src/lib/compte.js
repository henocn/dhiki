import { useSyncExternalStore } from 'react';
import { codesLocaux } from '../components/parcours/codesQuestions.js';
import { api } from './api.js';
import { ecritsLocaux } from './ecrits.js';
import { favorisLocaux, meteoLocale } from './local.js';

/*
 * Compte de la personne : session, fenêtre de connexion et synchronisation de Mon espace.
 * La météo, les écrits et les favoris restent dans le navigateur pour s'afficher tout de suite ;
 * chaque changement est recopié dans le compte. À la déconnexion, ils sont effacés du téléphone.
 */

const MAGASINS = { meteo: meteoLocale, ecrits: ecritsLocaux, favoris: favorisLocaux };
const CLE_PROPRIETAIRE = 'dhiki_proprietaire';
const IDENTITES = { meteo: (e) => e.jour, ecrits: (e) => e.id, favoris: (e) => `${e.type}:${e.slug}` };
const LIMITES = { meteo: 400, ecrits: 50, favoris: 300 };

let etat = { statut: 'chargement', compte: null, google: null, fenetre: null };
let apres = null;
const abonnes = new Set();

// Met à jour l'état et prévient les composants.
function changer(partiel) {
  etat = { ...etat, ...partiel };
  abonnes.forEach((f) => f());
}

// Hook : { statut: 'chargement' | 'invite' | 'connecte', compte, google, fenetre }.
export function useCompte() {
  return useSyncExternalStore(
    (cb) => {
      abonnes.add(cb);
      return () => abonnes.delete(cb);
    },
    () => etat,
    () => etat,
  );
}

/* ───────────── Fenêtre de connexion ───────────── */

// Ouvre la fenêtre (mode « inscription », « connexion » ou « oubli »), avec une raison facultative.
export function ouvrirCompte(mode = 'connexion', raison = null) {
  changer({ fenetre: { mode, raison } });
}

// Passe d'un mode à l'autre dans la fenêtre ouverte.
export function changerMode(mode) {
  changer({ fenetre: { ...etat.fenetre, mode } });
}

// Ferme la fenêtre et oublie l'action en attente.
export function fermerCompte() {
  apres = null;
  changer({ fenetre: null });
}

// Lance l'action si la personne est connectée ; sinon propose de créer un compte, puis la lance.
export function exigerCompte(raison, action) {
  if (etat.compte) {
    action?.();
    return true;
  }
  apres = action ?? null;
  ouvrirCompte('inscription', raison);
  return false;
}

/* ───────────── Synchronisation de Mon espace ───────────── */

const derniers = {};
const enAttente = new Set();
let minuteur = null;
let application = false;

// Compte dont les données sont sur ce téléphone ({ id, pseudo, email }), ou null.
function proprietaire() {
  try {
    return JSON.parse(localStorage.getItem(CLE_PROPRIETAIRE));
  } catch {
    return null;
  }
}

// Retient (ou oublie) le compte dont les données sont sur ce téléphone.
function marquer(compte) {
  try {
    if (compte) localStorage.setItem(CLE_PROPRIETAIRE, JSON.stringify(compte));
    else localStorage.removeItem(CLE_PROPRIETAIRE);
  } catch {
    /* stockage indisponible */
  }
}

// Réunit la liste du téléphone et celle du compte, sans doublon (celle du téléphone l'emporte).
function fusionner(cle, locale, serveur) {
  const parId = new Map();
  for (const e of [...serveur, ...locale]) parId.set(IDENTITES[cle](e), e);
  const tri = cle === 'meteo' ? (a, b) => b.jour.localeCompare(a.jour) : (a, b) => String(b.date ?? '').localeCompare(String(a.date ?? ''));
  return [...parId.values()].sort(tri).slice(0, LIMITES[cle]);
}

// Recopie une liste dans le compte ; réessaie plus tard si le réseau manque.
async function envoyer(cle, keepalive = false) {
  try {
    await api(`/compte/donnees/${cle}`, { method: 'PUT', body: { valeur: MAGASINS[cle].lire() }, keepalive });
  } catch (error) {
    if (error.status === 401) {
      enAttente.add(cle);
      ouvrirCompte('connexion', 'Reconnecte-toi pour enregistrer tes changements.');
    } else if (error.status === 0 || error.status >= 500) {
      enAttente.add(cle);
      planifier(15000);
    }
  }
}

// Envoie ce qui attend, après un court délai (plusieurs changements rapprochés partent ensemble).
function planifier(delai = 800) {
  clearTimeout(minuteur);
  minuteur = setTimeout(() => vider(), delai);
}

// Envoie tout ce qui attend.
function vider(keepalive = false) {
  clearTimeout(minuteur);
  const cles = [...enAttente];
  enAttente.clear();
  return Promise.all(cles.map((cle) => envoyer(cle, keepalive)));
}

// Repère ce qui a changé sur le téléphone et le recopie dans le compte.
function surChangementLocal() {
  if (!etat.compte || application) return;
  for (const [cle, magasin] of Object.entries(MAGASINS)) {
    const valeur = magasin.lire();
    if (valeur !== derniers[cle]) {
      derniers[cle] = valeur;
      enAttente.add(cle);
    }
  }
  if (enAttente.size) planifier();
}

if (typeof window !== 'undefined') {
  window.addEventListener('dhiki:local', surChangementLocal);
  window.addEventListener('pagehide', () => enAttente.size && vider(true));
}

// Remplace (ou complète) les données du téléphone avec celles du compte.
async function ouvrir(compte) {
  changer({ statut: 'connecte', compte });
  let serveur;
  try {
    serveur = await api('/compte/donnees');
  } catch {
    return;
  }
  const fusion = proprietaire()?.id !== compte.id || enAttente.size > 0;
  application = true;
  for (const [cle, magasin] of Object.entries(MAGASINS)) {
    const distant = serveur[cle] ?? [];
    const valeur = fusion ? fusionner(cle, magasin.lire(), distant) : distant;
    magasin.modifier(() => valeur);
    derniers[cle] = magasin.lire();
    if (fusion && JSON.stringify(valeur) !== JSON.stringify(distant)) enAttente.add(cle);
  }
  application = false;
  marquer(compte);
  if (enAttente.size) vider();

  // Questions envoyées avant les comptes : rattachées au compte, puis leurs codes sont oubliés.
  const codes = codesLocaux.lire().map((c) => c.code);
  if (codes.length) api('/compte/questions/rattacher', { method: 'POST', body: { codes } }).then(() => codesLocaux.vider(), () => {});
}

// Efface du téléphone tout ce qui appartient au compte.
function oublierTelephone() {
  clearTimeout(minuteur);
  enAttente.clear();
  application = true;
  Object.values(MAGASINS).forEach((m) => m.vider());
  application = false;
  Object.keys(derniers).forEach((k) => delete derniers[k]);
  marquer(null);
}

/* ───────────── Actions ───────────── */

// Au chargement du site : retrouve la session (ou garde le compte du téléphone si le réseau manque).
export async function demarrer() {
  try {
    const { compte, google } = await api('/compte/session');
    changer({ google });
    if (compte) return ouvrir(compte);
    if (proprietaire()) oublierTelephone();
  } catch {
    const garde = proprietaire();
    if (garde) return changer({ statut: 'connecte', compte: garde });
  }
  return changer({ statut: 'invite', compte: null });
}

// Fin de connexion : données à jour, fenêtre fermée, puis l'action qui attendait.
async function connecte(compte) {
  await ouvrir(compte);
  const action = apres;
  apres = null;
  changer({ fenetre: null });
  action?.();
}

export async function inscrire(donnees) {
  await connecte((await api('/compte/inscription', { method: 'POST', body: donnees })).compte);
}

export async function connecter(donnees) {
  await connecte((await api('/compte/connexion', { method: 'POST', body: donnees })).compte);
}

export async function connecterGoogle(credential) {
  await connecte((await api('/compte/google', { method: 'POST', body: { credential } })).compte);
}

export async function demanderLien(email) {
  await api('/compte/mot-de-passe/oubli', { method: 'POST', body: { email } });
}

export async function nouveauMotDePasse(jeton, motDePasse) {
  await connecte((await api('/compte/mot-de-passe/nouveau', { method: 'POST', body: { jeton, motDePasse } })).compte);
}

// Déconnexion : envoie ce qui attend, ferme la session, efface le téléphone.
export async function deconnecter() {
  await vider().catch(() => {});
  await api('/compte/deconnexion', { method: 'POST' }).catch(() => {});
  oublierTelephone();
  changer({ statut: 'invite', compte: null });
}

// Supprime le compte et tout son contenu, définitivement.
export async function supprimerCompte() {
  await api('/compte', { method: 'DELETE' });
  oublierTelephone();
  changer({ statut: 'invite', compte: null });
}
