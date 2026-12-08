/*
 * Identité visuelle de chaque thème (rubrique). Les cartes de thème sont des « affiches » :
 * elles gardent leurs couleurs propres, en mode jour comme en mode nuit.
 * teinte = fond de l'affiche, encre = texte posé dessus, accent = couleur forte de l'emblème.
 */
export const THEMES = {
  anxiete: { teinte: '#cdebe4', encre: '#0d3a2f', accent: '#16735a', clair: '#ffffff', phrase: 'Quand ça serre dans la poitrine' },
  sommeil: { teinte: '#1f2660', encre: '#eef0ff', accent: '#f2b33d', clair: '#9aa6ff', phrase: 'Quand la nuit n’en finit pas' },
  confiance: { teinte: '#fbe3a6', encre: '#3a2406', accent: '#c2412a', clair: '#ffffff', phrase: 'Quand tu doutes de toi' },
  relations: { teinte: '#cfe0f7', encre: '#14284a', accent: '#c2412a', clair: '#ffffff', phrase: 'Quand les autres pèsent' },
  deuil: { teinte: '#dcd8ee', encre: '#221a4d', accent: '#4c3f99', clair: '#ffffff', phrase: 'Quand quelqu’un manque' },
  emotions: { teinte: '#f8d2c4', encre: '#45150a', accent: '#2b3990', clair: '#ffffff', phrase: 'Quand tout déborde' },
  concentration: { teinte: '#e3ebc8', encre: '#26300c', accent: '#16735a', clair: '#ffffff', phrase: 'Quand ta tête s’éparpille' },
  identite: { teinte: '#2b3990', encre: '#ffffff', accent: '#f2b33d', clair: '#9aa6ff', phrase: 'Quand tu te cherches' },
};

const PAR_DEFAUT = { teinte: '#eceee6', encre: '#161a2e', accent: '#2b3990', clair: '#ffffff', phrase: '' };

// Renvoie l'identité visuelle d'un thème à partir de son slug.
export function themeDe(slug) {
  return THEMES[slug] ?? PAR_DEFAUT;
}

/*
 * Les outils (exercices) sont rangés par besoin plutôt que par technique :
 * on cherche « me calmer », pas « respiration 4-7-8 ».
 */
export const BESOINS = [
  { id: 'apaiser', libelle: 'M’apaiser', phrase: 'Calmer le corps quand ça monte', types: ['respiration', 'ancrage', 'scan'] },
  { id: 'exprimer', libelle: 'Mettre des mots', phrase: 'Écrire pour y voir plus clair', types: ['journal', 'ecriture'] },
  { id: 'comprendre', libelle: 'Mieux me connaître', phrase: 'Savoir ce qui compte pour toi', types: ['valeurs'] },
  { id: 'relations', libelle: 'Mieux communiquer', phrase: 'S’exercer à écouter et à dire non', types: ['ecoute', 'limites'] },
  { id: 'avancer', libelle: 'Me concentrer', phrase: 'Travailler sans m’épuiser', types: ['pomodoro'] },
];

// Renvoie le besoin auquel appartient un type d'exercice.
export function besoinDe(type) {
  return BESOINS.find((b) => b.types.includes(type)) ?? BESOINS[0];
}

// Durée lisible d'un exercice à partir de sa méta (« 3 min ») ou de son type.
export const DUREES_TYPE = {
  respiration: '2-3 min',
  ancrage: '3 min',
  scan: '4 min',
  journal: '5 min',
  ecriture: '10 min',
  valeurs: '5 min',
  ecoute: '4 min',
  limites: '4 min',
  pomodoro: '25 min',
};
