/*
 * Contacts d'aide affichés partout sur le site (fenêtre d'urgence, page Aide, assistant).
 * À FAIRE VÉRIFIER par l'équipe avant la mise en ligne : n'afficher que des numéros confirmés.
 * Un champ vide masque automatiquement le bouton correspondant.
 */
export const SECOURS = [
  { nom: 'Police secours', numero: '117' },
  { nom: 'Sapeurs-pompiers', numero: '118' },
];

// Écoute DHIKI : professionnel·le joignable quand le jeune choisit « quelqu'un que je ne connais pas ».
export const ECOUTE = {
  nom: 'Écoute DHIKI',
  description: 'Un·e professionnel·le formé·e à l’écoute, sans jugement.',
  telephone: '',
  whatsapp: '', // numéro international sans « + » ni espace, ex. 22890000000
  horaires: '',
};

// Construit un lien WhatsApp avec un message prérempli discret.
export function lienWhatsApp(numero, message = 'Bonjour, je vous écris depuis DHIKI.') {
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(message)}` : null;
}

export const LIENS_PROCHE = ['Parent', 'Frère / sœur', 'Ami·e', 'Enseignant·e', 'Autre'];
