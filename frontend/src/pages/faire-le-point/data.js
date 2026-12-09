/*
 * Contenus du parcours « Faire le point ». Les humeurs viennent du vocabulaire partagé (lib/meteo.js).
 * Les messages sont à faire relire par un·e professionnel·le avant la mise en ligne.
 */

// Ce qui pèse : thèmes associés pour enrichir les suggestions du bilan.
export const CONTEXTES = [
  { id: 'ecole', libelle: 'École', rubriques: ['concentration', 'anxiete'] },
  { id: 'famille', libelle: 'Famille', rubriques: ['relations'] },
  { id: 'amities', libelle: 'Amitiés', rubriques: ['relations'] },
  { id: 'amour', libelle: 'Amour', rubriques: ['relations', 'emotions'] },
  { id: 'argent', libelle: 'Argent', rubriques: ['anxiete'] },
  { id: 'avenir', libelle: 'Avenir', rubriques: ['identite', 'anxiete'] },
  { id: 'sante', libelle: 'Santé', rubriques: ['sommeil', 'anxiete'] },
  { id: 'solitude', libelle: 'Solitude', rubriques: ['relations', 'emotions'] },
  { id: 'inconnu', libelle: 'Je ne sais pas', rubriques: [] },
];

export const REPONSES_AIDE = [
  { id: 'oui', libelle: 'Oui' },
  { id: 'non', libelle: 'Non' },
  { id: 'sais', libelle: 'Je ne sais pas' },
];

// Humeurs « lourdes » : une intensité de 8 ou plus déclenche la proposition de soutien.
export const HUMEURS_LOURDES = ['fatigue', 'anxieux', 'perdu', 'triste', 'colere', 'sansEspoir'];

// Les quatre étapes du parcours, montrées dès l'accueil (on sait où on va).
export const ETAPES = ['Ta météo', 'Son intensité', 'Ce qui pèse', 'En parler'];

// Phrase qui rebondit sur l'humeur choisie, au-dessus de la question suivante.
export const ACCUSES = {
  rayonnant: 'Rayonnant·e : c’est une belle chose à ressentir. Dis-m’en un peu plus.',
  serein: 'Serein·e… c’est bon à entendre. Cet espace t’appartient entièrement.',
  mitige: 'Mitigé·e : ni tout à fait bien, ni vraiment mal. C’est une vraie météo, elle aussi.',
  fatigue: 'Fatigué·e… ton corps et ta tête te demandent de ralentir. C’est déjà bien de le reconnaître.',
  anxieux: 'L’anxiété, c’est inconfortable à porter. Je t’entends, et c’est bien que tu prennes ce moment.',
  perdu: 'Se sentir perdu·e, c’est difficile à vivre. Tu n’es pas seul·e dans ça.',
  triste: 'La tristesse, ça pèse. Prends tout le temps qu’il te faut ici.',
  colere: 'La colère dit quelque chose d’important sur ce qui compte pour toi. Je t’entends.',
  sansEspoir: 'Quand on ne voit plus d’issue, tout paraît lourd. Merci d’avoir mis des mots dessus : c’est déjà un pas.',
};

// Accusé après l'intensité (étape « ce qui pèse »).
export function accuseIntensite(valeur) {
  if (valeur <= 3) return 'Merci de prendre ce moment pour toi.';
  if (valeur <= 6) return 'C’est important de le reconnaître.';
  return 'C’est intense. Tu as bien fait de venir ici.';
}

// Traduit une intensité de 1 à 10 en un mot simple.
export function motIntensite(valeur) {
  if (valeur <= 3) return 'Un peu';
  if (valeur <= 6) return 'Assez';
  if (valeur <= 8) return 'Beaucoup';
  return 'Énormément';
}

// Outil suggéré pour chaque météo : [slug d'exercice, choix éventuel].
export const OUTIL_SUGGERE = {
  rayonnant: ['journal', 'gratitude'],
  serein: ['journal', 'gratitude'],
  mitige: ['journal', 'emotions'],
  fatigue: ['respirer', 'calme'],
  anxieux: ['respirer', 'calme'],
  perdu: ['valeurs'],
  triste: ['journal', 'emotions'],
  colere: ['respirer', 'colere'],
  sansEspoir: ['respirer', 'calme'],
};

/* Trois niveaux par humeur : faible (1-3), modéré (4-6), fort (7-10). À faire valider par un·e professionnel·le. */
export const MESSAGES = {
  serein: [
    'Ce calme que tu ressens, c’est une vraie richesse. Profites-en pour ancrer de bonnes habitudes et explorer ce qui te nourrit vraiment.',
    'Ton calme intérieur est une ressource solide. Tu peux avancer avec sérénité : continue à cultiver cet espace de paix en toi.',
    'Un calme aussi profond est précieux, mais veille à ne pas le confondre avec une mise à distance de tes émotions. Reste en contact avec toi-même et avec les personnes qui comptent pour toi.',
  ],
  rayonnant: [
    'C’est beau de se sentir comme ça. Savoure ce moment : ces instants de joie légère sont une réserve d’énergie pour les jours plus difficiles.',
    'Ce bonheur que tu ressens est réel et tu mérites de le vivre pleinement. Partage-le, profites-en : il te revient entièrement.',
    'Quand le bonheur est aussi intense, il peut parfois venir avec la peur de le perdre. Tu n’as pas à le retenir : permets-toi juste d’être là, dans ce moment, sans pression.',
  ],
  mitige: [
    'Un jour un peu entre-deux, ça arrive à tout le monde. Pas besoin de le régler : remarque juste ce qui te ferait un peu de bien aujourd’hui.',
    'Être mitigé·e, c’est souvent porter plusieurs choses à la fois. Mettre des mots dessus aide à démêler ce qui va de ce qui pèse.',
    'Quand tout est mélangé à ce point, ça fatigue. Tu as le droit de ne pas savoir. Écrire ou en parler à quelqu’un peut t’aider à y voir plus clair.',
  ],
  anxieux: [
    'L’anxiété que tu ressens, même légère, mérite d’être écoutée. Elle te dit quelque chose : essaie de repérer ce qui la déclenche.',
    'Ce niveau d’anxiété peut peser lourd au quotidien. Tu n’es pas seul·e dans ce que tu vis, et il y a des outils concrets pour t’aider à souffler.',
    'Ce que tu ressens là est intense et réel. C’est courageux de le reconnaître. Prendre soin de toi maintenant, c’est une priorité, et si tu en as besoin, parler à quelqu’un est une force, pas une faiblesse.',
  ],
  triste: [
    'Une petite tristesse peut s’installer sans raison apparente. C’est humain. Accueille ce que tu ressens avec douceur, sans te forcer à aller bien.',
    'La tristesse que tu portes est réelle, et elle mérite ta compassion, envers toi-même d’abord. Prends le temps dont tu as besoin, sans te presser.',
    'Une tristesse aussi profonde mérite une attention particulière. Tu n’as pas à la traverser seul·e. Parler à quelqu’un de confiance (un·e ami·e, un proche, un·e professionnel·le) peut vraiment faire une différence.',
  ],
  fatigue: [
    'Un peu de fatigue après une période chargée, c’est normal. Ton corps te demande de ralentir : écoute-le sans culpabiliser.',
    'La fatigue que tu ressens est un signal important. Ton corps et ton esprit ont besoin de vrai repos : pas juste de nuits courtes, mais d’espace pour récupérer.',
    'Une fatigue aussi profonde ne se résout pas avec une bonne nuit. Prends-la au sérieux. Si elle dure, parler à un·e professionnel·le peut vraiment t’aider à comprendre ce qui se passe.',
  ],
  colere: [
    'Une pointe de colère peut être un signal utile : elle te montre ce qui compte pour toi et ce que tu ne veux plus tolérer. Écoute-la.',
    'La colère que tu ressens a sa raison d’être. Elle mérite d’être entendue, pas étouffée. Trouve un espace pour l’exprimer sans te faire du mal.',
    'Quand la colère est aussi forte, elle peut être épuisante à porter. Ne la laisse pas s’accumuler. Parler, écrire, bouger : trouve ce qui te permet de la traverser sans qu’elle te traverse toi.',
  ],
  perdu: [
    'Se sentir un peu perdu·e, c’est souvent le début d’une réflexion importante. L’incertitude n’est pas une ennemie : elle peut être le signe que tu grandis.',
    'La confusion que tu ressens signale souvent une période de transition. Tu cherches quelque chose, et c’est une démarche courageuse, même si elle est inconfortable.',
    'Se sentir aussi perdu·e peut être vraiment déstabilisant. Tu n’as pas à trouver toutes les réponses seul·e. Parfois, mettre des mots sur ce qu’on ressent avec quelqu’un d’autre aide à y voir plus clair.',
  ],
  sansEspoir: [
    'Ce sentiment que rien ne bougera peut s’installer doucement. Il ne dit pas la vérité sur ton avenir : il dit surtout que tu es fatigué·e de porter quelque chose. En parler à quelqu’un de confiance peut alléger ce poids.',
    'Se sentir sans espoir, c’est épuisant. Ce n’est pas une faiblesse, et ce n’est pas définitif, même si ça en a l’air. Tu mérites du soutien : un·e professionnel·le peut t’aider à retrouver un peu de lumière, pas à pas.',
    'Ce que tu ressens est très lourd, et tu n’as pas à le porter seul·e. Parle dès maintenant à quelqu’un : un proche, un·e professionnel·le, ou l’aide d’urgence si tu as des pensées qui te font peur. Ta vie compte.',
  ],
};
