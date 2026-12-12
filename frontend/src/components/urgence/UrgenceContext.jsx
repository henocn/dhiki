import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const UrgenceContext = createContext(null);

const ETAPES_OUVERTURE = ['choix', 'proche'];

/*
 * Partage l'état d'ouverture de la fenêtre « Besoin d'aide immédiate » entre toutes les pages.
 * `ouvrirUrgence('proche')` ouvre directement le formulaire « Prévenir un proche » ;
 * sans argument (ou depuis un onClick), la fenêtre s'ouvre sur le premier écran.
 */
export function UrgenceProvider({ children }) {
  const [ouvert, setOuvert] = useState(false);
  const [etapeDepart, setEtapeDepart] = useState('choix');
  const ouvrirUrgence = useCallback((etape) => {
    setEtapeDepart(ETAPES_OUVERTURE.includes(etape) ? etape : 'choix');
    setOuvert(true);
  }, []);
  const fermerUrgence = useCallback(() => setOuvert(false), []);
  const value = useMemo(() => ({ ouvert, etapeDepart, ouvrirUrgence, fermerUrgence }), [ouvert, etapeDepart, ouvrirUrgence, fermerUrgence]);
  return <UrgenceContext.Provider value={value}>{children}</UrgenceContext.Provider>;
}

// Accède à l'ouverture / fermeture de la fenêtre d'urgence.
export function useUrgence() {
  const context = useContext(UrgenceContext);
  if (!context) throw new Error('useUrgence doit être utilisé dans <UrgenceProvider>.');
  return context;
}
