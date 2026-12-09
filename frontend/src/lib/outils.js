/*
 * Outils regroupés : une seule page par technique (« Respirer », « Journal ») avec un choix (?choix=…).
 * Les anciennes adresses restent valables : elles mènent à la page commune, sur le bon choix.
 */
export const FUSIONS = {
  'respiration-urgence': ['respirer', 'calme'],
  'respiration-4-7-8': ['respirer', 'sommeil'],
  'respiration-sommeil': ['respirer', 'sommeil'],
  'respiration-colere': ['respirer', 'colere'],
  'respiration-concentration': ['respirer', 'recentrer'],
  'journal-emotions': ['journal', 'emotions'],
  gratitude: ['journal', 'gratitude'],
  'journal-relations': ['journal', 'relations'],
};

// Adresse d'un outil, ouverte sur un choix précis si besoin.
export function lienOutil(slug, choix) {
  const [cible, choixFusion] = FUSIONS[slug] ?? [slug, null];
  const c = choix ?? choixFusion;
  return `/exercices/${cible}${c ? `?choix=${encodeURIComponent(c)}` : ''}`;
}

// Raccourcis utilisés dans le site.
export const RESPIRER_CALME = lienOutil('respirer', 'calme');
