import { useEffect } from 'react';
import { preferencesLocales } from './local.js';

// Applique le thème au document : choix enregistré, sinon préférence du système.
function appliquer(theme) {
  const systemeNuit = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const final = theme ?? (systemeNuit ? 'nuit' : 'jour');
  document.documentElement.dataset.theme = final;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', final === 'nuit' ? '#0d1024' : '#f5f6f1');
  return final;
}

// Hook : thème courant ('jour' | 'nuit') et fonction de bascule.
export function useTheme() {
  const { theme, tailleTexte } = preferencesLocales.utiliser();
  // Taille du texte choisie dans Mon espace (1 = normale) : agrandit toute l'interface en rem.
  useEffect(() => {
    document.documentElement.style.fontSize = tailleTexte && tailleTexte !== 1 ? `${tailleTexte * 100}%` : '';
  }, [tailleTexte]);
  useEffect(() => {
    appliquer(theme);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const suivre = () => appliquer(preferencesLocales.lire().theme);
    mq?.addEventListener('change', suivre);
    return () => mq?.removeEventListener('change', suivre);
  }, [theme]);
  const courant = typeof document !== 'undefined' ? document.documentElement.dataset.theme || 'jour' : 'jour';
  // Passe du jour à la nuit et inversement (le choix est mémorisé sur l'appareil).
  const basculer = () => preferencesLocales.modifier((p) => ({ ...p, theme: (document.documentElement.dataset.theme === 'nuit' ? 'jour' : 'nuit') }));
  return { theme: theme ?? courant, basculer };
}
