/*
 * Petits utilitaires du back-office : dates en français, libellés des rôles et des statuts.
 * Les couleurs de statut suivent le design « Tissage » : clay = urgence, gold = à traiter,
 * palm = fait / en ligne, indigo = en cours, gris = archivé.
 */

export const BASE = '/admin';

const relatif = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
const dateHeure = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lome' });
const dateSeule = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lome' });
const nombre = new Intl.NumberFormat('fr-FR');

// « il y a 12 min », « hier », « dans 3 jours »… à partir d'une date ISO.
export function ilYa(iso, maintenant = Date.now()) {
  if (!iso) return '';
  const secondes = Math.round((new Date(iso).getTime() - maintenant) / 1000);
  const abs = Math.abs(secondes);
  if (abs < 45) return 'à l’instant';
  if (abs < 3600) return relatif.format(Math.round(secondes / 60), 'minute');
  if (abs < 86400) return relatif.format(Math.round(secondes / 3600), 'hour');
  if (abs < 86400 * 30) return relatif.format(Math.round(secondes / 86400), 'day');
  if (abs < 86400 * 365) return relatif.format(Math.round(secondes / (86400 * 30)), 'month');
  return relatif.format(Math.round(secondes / (86400 * 365)), 'year');
}

// Minutes écoulées depuis une date ISO.
export function minutesDepuis(iso, maintenant = Date.now()) {
  return iso ? (maintenant - new Date(iso).getTime()) / 60000 : 0;
}

// Durée lisible à partir d'un nombre d'heures (« 5 h », « 2 jours »).
export function duree(heures) {
  if (heures == null) return '';
  if (heures < 1) return 'moins d’une heure';
  if (heures < 48) return `${heures} h`;
  return `${Math.round(heures / 24)} jours`;
}

// Date et heure complètes (fuseau de Lomé).
export function dateComplete(iso) {
  return iso ? dateHeure.format(new Date(iso)) : '';
}

// Date sans l'heure, en toutes lettres.
export function dateCourte(iso) {
  return iso ? dateSeule.format(new Date(iso)) : '';
}

// Nombre formaté à la française (1 840 → « 1 840 »).
export function chiffre(n) {
  return n == null ? '' : nombre.format(n);
}

// Pluriel simple : pluriel(3, 'question') → « 3 questions ».
export function pluriel(n, singulier, plurielForme = `${singulier}s`) {
  return `${n} ${n > 1 ? plurielForme : singulier}`;
}

// Prénom (premier mot du nom affiché).
export function prenom(nom) {
  return (nom ?? '').trim().split(/\s+/)[0] || '';
}

// Initiales (deux lettres) d'un nom.
export function initiales(nom) {
  return (nom ?? '?')
    .trim()
    .split(/\s+/)
    .map((m) => m[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const ROLES = {
  admin: { libelle: 'Admin', description: 'Accès à tout, y compris l’équipe et les contacts d’urgence.' },
  editeur: { libelle: 'Éditeur·rice', description: 'Écrit et publie les articles, modère les témoignages.' },
  moderateur: { libelle: 'Modérateur·rice', description: 'Modère les questions publiques et les témoignages.' },
  professionnel: { libelle: 'Professionnel·le', description: 'Répond aux questions (y compris confidentielles) et suit les urgences.' },
};

// Nom du rôle en français.
export function libelleRole(role) {
  return ROLES[role]?.libelle ?? role;
}

/* Statuts : libellé + ton de couleur (toujours affichés avec du texte, jamais la couleur seule). */
export const STATUTS = {
  urgence: {
    nouvelle: { libelle: 'Nouvelle', ton: 'clay' },
    en_cours: { libelle: 'En cours', ton: 'indigo' },
    traitee: { libelle: 'Traitée', ton: 'palm' },
  },
  publique: {
    en_attente: { libelle: 'À modérer', ton: 'gold' },
    publiee: { libelle: 'En ligne, sans réponse', ton: 'indigo' },
    repondue: { libelle: 'Répondue', ton: 'palm' },
    rejetee: { libelle: 'Non publiée', ton: 'gris' },
  },
  confidentielle: {
    en_attente: { libelle: 'À traiter', ton: 'gold' },
    attribuee: { libelle: 'Attribuée', ton: 'indigo' },
    repondue: { libelle: 'Répondue', ton: 'palm' },
    close: { libelle: 'Close', ton: 'gris' },
  },
  temoignage: {
    brouillon: { libelle: 'À modérer', ton: 'gold' },
    relecture: { libelle: 'À modérer', ton: 'gold' },
    publie: { libelle: 'En ligne', ton: 'palm' },
    archive: { libelle: 'Retiré', ton: 'gris' },
  },
  article: {
    brouillon: { libelle: 'Brouillon', ton: 'gris' },
    relecture: { libelle: 'À relire', ton: 'gold' },
    publie: { libelle: 'En ligne', ton: 'palm' },
    archive: { libelle: 'Archivé', ton: 'gris' },
  },
};

// Libellé et ton d'un statut pour un type d'élément.
export function statutDe(type, statut) {
  return STATUTS[type]?.[statut] ?? { libelle: statut, ton: 'gris' };
}

const ACTIVITE = {
  question_publique: {
    publier: 'a publié une question',
    rejeter: 'a retiré une question',
    repondre: 'a répondu à une question publique',
    modifier_reponse: 'a corrigé une réponse',
  },
  question_confidentielle: {
    repondre: 'a répondu à une question confidentielle',
    attribuer: 'a attribué une question confidentielle',
    clore: 'a clos une question confidentielle',
  },
  urgence: { changer_statut: 'a mis à jour une demande d’urgence' },
  temoignage: {
    publier: 'a publié un témoignage',
    archiver: 'a retiré un témoignage',
    modifier: 'a corrigé un témoignage',
    supprimer: 'a supprimé un témoignage',
  },
  article: {
    creer: 'a créé un article',
    modifier: 'a modifié un article',
    changer_statut: 'a changé le statut d’un article',
    archiver: 'a archivé un article',
  },
  contact_urgence: {
    creer: 'a ajouté un contact d’urgence',
    modifier: 'a modifié un contact d’urgence',
    supprimer: 'a supprimé un contact d’urgence',
  },
  utilisateur: {
    creer: 'a ajouté une personne à l’équipe',
    modifier: 'a modifié un compte de l’équipe',
    reinitialiser_mot_de_passe: 'a réinitialisé un mot de passe',
    changer_mot_de_passe: 'a changé son mot de passe',
  },
};

// Phrase d'activité (« a publié un témoignage ») à partir d'une ligne du journal.
export function phraseActivite({ entite, action }) {
  return ACTIVITE[entite]?.[action] ?? 'a fait une modification';
}

// Lien vers l'écran concerné par une ligne d'activité.
export function lienActivite({ entite, entiteId }) {
  switch (entite) {
    case 'question_publique':
      return `${BASE}/questions/publiques?statut=toutes&id=${entiteId}`;
    case 'question_confidentielle':
      return `${BASE}/questions/confidentielles?statut=toutes&id=${entiteId}`;
    case 'urgence':
      return `${BASE}/urgences?statut=toutes&id=${entiteId}`;
    case 'temoignage':
      return `${BASE}/temoignages?statut=toutes`;
    case 'article':
      return `${BASE}/articles/${entiteId}`;
    case 'contact_urgence':
      return `${BASE}/contacts`;
    case 'utilisateur':
      return `${BASE}/equipe`;
    default:
      return null;
  }
}

// Adresse d'une page du site public (sur le sous-domaine « admin. », le site est sur le domaine principal).
export function urlSite(chemin = '/') {
  if (typeof window === 'undefined') return chemin;
  const { protocol, hostname, port } = window.location;
  if (!hostname.startsWith('admin.')) return chemin;
  return `${protocol}//${hostname.slice('admin.'.length)}${port ? `:${port}` : ''}${chemin}`;
}
