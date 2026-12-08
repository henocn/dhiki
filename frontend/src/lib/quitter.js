import { useEffect } from 'react';

/*
 * « Quitter ce site » (modèle GOV.UK Exit this page) : remplace immédiatement la page par un site neutre,
 * sans laisser DHIKI dans le bouton « précédent ». Raccourci : appuyer 3 fois sur Maj en moins de 5 secondes.
 */
export const SITE_NEUTRE = 'https://www.google.com/search?q=m%C3%A9t%C3%A9o+lom%C3%A9';

// Quitte le site sur-le-champ : voile immédiat, brouillons de session effacés, redirection sans référent.
export function quitterLeSite() {
  try {
    sessionStorage.clear();
  } catch {
    /* ignoré */
  }
  document.documentElement.style.background = '#ffffff';
  document.body.style.visibility = 'hidden';
  document.title = 'Météo';
  window.location.replace(SITE_NEUTRE);
}

// Hook : active le raccourci clavier « Maj ×3 ».
export function useRaccourciQuitter() {
  useEffect(() => {
    let appuis = [];
    const surTouche = (event) => {
      if (event.key !== 'Shift' || event.repeat) return;
      const maintenant = Date.now();
      appuis = [...appuis.filter((t) => maintenant - t < 5000), maintenant];
      if (appuis.length >= 3) quitterLeSite();
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, []);
}
