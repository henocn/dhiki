/*
 * « Météo intérieure » : vocabulaire partagé des humeurs (accueil, Faire le point, Mon espace, assistant).
 * La métaphore météo est non diagnostique : une humeur passe, comme le temps.
 * couleur = couleur du carré dans « Mon tissu » ; rubriques = thèmes suggérés ; fragile = proposer du soutien.
 */
export const HUMEURS = [
  { id: 'rayonnant', libelle: 'Rayonnant·e', icone: 'soleil', couleur: '#f2b33d', rubriques: ['confiance', 'relations'], fragile: false },
  { id: 'serein', libelle: 'Serein·e', icone: 'calme', couleur: '#16735a', rubriques: ['emotions', 'sommeil'], fragile: false },
  { id: 'mitige', libelle: 'Mitigé·e', icone: 'eclaircie', couleur: '#7cc8bc', rubriques: ['emotions', 'identite'], fragile: false },
  { id: 'fatigue', libelle: 'Fatigué·e', icone: 'lune', couleur: '#9b8fd9', rubriques: ['sommeil', 'concentration'], fragile: false },
  { id: 'anxieux', libelle: 'Anxieux·se', icone: 'vent', couleur: '#4f8fb0', rubriques: ['anxiete', 'concentration'], fragile: false },
  { id: 'perdu', libelle: 'Perdu·e', icone: 'brouillard', couleur: '#8a8fa6', rubriques: ['identite', 'confiance'], fragile: false },
  { id: 'triste', libelle: 'Triste', icone: 'pluie', couleur: '#2b3990', rubriques: ['emotions', 'deuil'], fragile: false },
  { id: 'colere', libelle: 'En colère', icone: 'orage', couleur: '#c2412a', rubriques: ['emotions', 'relations'], fragile: false },
  { id: 'sansEspoir', libelle: 'Sans espoir', icone: 'nuit', couleur: '#2c2f4a', rubriques: ['emotions', 'deuil'], fragile: true },
];

// Retrouve une humeur par son identifiant.
export function humeurDe(id) {
  return HUMEURS.find((h) => h.id === id) ?? null;
}

// Phrase d'accueil quand une humeur est choisie (validation, jamais de jugement).
export const ACCUEILS = {
  rayonnant: 'Ça fait du bien à lire. Garde un peu de cette lumière pour les jours gris.',
  serein: 'Un moment calme, c’est précieux. Profites-en pour souffler.',
  mitige: 'Ni tout à fait bien, ni vraiment mal. C’est une vraie météo, elle aussi.',
  fatigue: 'Ton corps et ta tête demandent du repos. Ce n’est pas de la paresse.',
  anxieux: 'Quand ça s’agite à l’intérieur, ralentir le souffle aide vraiment.',
  perdu: 'Ne pas savoir où on en est, c’est inconfortable. On peut y voir plus clair ensemble.',
  triste: 'La tristesse a le droit d’être là. Tu n’as pas à faire semblant ici.',
  colere: 'La colère dit que quelque chose compte pour toi. Elle mérite d’être écoutée.',
  sansEspoir: 'Merci de l’avoir dit. Ce que tu ressens est lourd, et tu n’as pas à le porter seul·e.',
};
