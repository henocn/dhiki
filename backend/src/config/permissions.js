// Permissions du back-office : une chaîne par domaine fonctionnel.
export const PERMISSIONS = Object.freeze({
  ARTICLES: 'articles',
  RUBRIQUES: 'rubriques',
  TEMOIGNAGES: 'temoignages',
  QUESTIONS_PUBLIQUES: 'questions_publiques',
  QUESTIONS_CONFIDENTIELLES: 'questions_confidentielles',
  URGENCES: 'urgences',
  CONTACTS_URGENCE: 'contacts_urgence',
  UTILISATEURS: 'utilisateurs',
  JOURNAL: 'journal',
});

export const ROLES = Object.freeze(['admin', 'editeur', 'moderateur', 'professionnel']);

const P = PERMISSIONS;

// Correspondance rôle → permissions (l'admin a tout).
export const PERMISSIONS_PAR_ROLE = Object.freeze({
  admin: Object.freeze(Object.values(P)),
  editeur: Object.freeze([P.ARTICLES, P.RUBRIQUES, P.TEMOIGNAGES]),
  moderateur: Object.freeze([P.QUESTIONS_PUBLIQUES, P.TEMOIGNAGES]),
  professionnel: Object.freeze([P.QUESTIONS_PUBLIQUES, P.QUESTIONS_CONFIDENTIELLES, P.URGENCES]),
});

// Entité du journal d'audit → permission nécessaire pour voir l'activité correspondante.
export const PERMISSION_PAR_ENTITE = Object.freeze({
  article: P.ARTICLES,
  temoignage: P.TEMOIGNAGES,
  question_publique: P.QUESTIONS_PUBLIQUES,
  question_confidentielle: P.QUESTIONS_CONFIDENTIELLES,
  urgence: P.URGENCES,
  contact_urgence: P.CONTACTS_URGENCE,
  utilisateur: P.UTILISATEURS,
});

// Liste les permissions d'un rôle (vide si le rôle est inconnu).
export function permissionsDuRole(role) {
  return [...(PERMISSIONS_PAR_ROLE[role] ?? [])];
}

// Indique si un rôle possède une permission.
export function aPermission(role, permission) {
  return (PERMISSIONS_PAR_ROLE[role] ?? []).includes(permission);
}
