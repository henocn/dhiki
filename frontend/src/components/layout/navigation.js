import { Compass, Home, MessageCircleHeart, Sprout, Wind } from 'lucide-react';

// Navigation principale (5 entrées maximum) : en-tête sur ordinateur, barre d'onglets sur mobile.
export const NAV_PRINCIPALE = [
  { to: '/', libelle: 'Accueil', icone: Home, end: true },
  { to: '/explorer', libelle: 'Explorer', icone: Compass },
  { to: '/outils', libelle: 'Outils', icone: Wind },
  { to: '/questions', libelle: 'Questions', icone: MessageCircleHeart },
  { to: '/mon-espace', libelle: 'Mon espace', icone: Sprout },
];

export const NAV_SECONDAIRE = [
  { to: '/faire-le-point', libelle: 'Faire le point' },
  { to: '/aider-un-proche', libelle: 'Aider un·e proche' },
  { to: '/aide', libelle: 'Trouver de l’aide' },
  { to: '/a-propos', libelle: 'À propos de Dhiki' },
];

export const NAV_LEGALE = [
  { to: '/confidentialite', libelle: 'Confidentialité' },
  { to: '/navigation-sure', libelle: 'Naviguer en sécurité' },
  { to: '/mentions-legales', libelle: 'Mentions légales' },
];
