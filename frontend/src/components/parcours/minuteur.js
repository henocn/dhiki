import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * Chronomètre fondé sur l'horloge (Date.now), pas sur le nombre de « tics » :
 * il reste juste même si l'onglet passe en arrière-plan (les navigateurs y ralentissent les intervalles).
 * Le temps ne s'écoule que lorsque `actif` est vrai. Tout s'arrête au démontage.
 */
export function useChrono(actif, frequence = 200) {
  const [ecoule, setEcoule] = useState(0);
  const cumul = useRef(0);
  const depart = useRef(null);

  useEffect(() => {
    if (!actif) return undefined;
    depart.current = Date.now();
    // Recalcule le temps écoulé à partir des horodatages.
    const maj = () => {
      if (depart.current !== null) setEcoule(cumul.current + Date.now() - depart.current);
    };
    const id = setInterval(maj, frequence);
    document.addEventListener('visibilitychange', maj);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', maj);
      if (depart.current !== null) cumul.current += Date.now() - depart.current;
      depart.current = null;
    };
  }, [actif, frequence]);

  // Remet le chronomètre à zéro (il continue de tourner s'il était actif).
  const reinitialiser = useCallback(() => {
    cumul.current = 0;
    if (depart.current !== null) depart.current = Date.now();
    setEcoule(0);
  }, []);

  return { ecoule, reinitialiser };
}

// Hook : vrai si l'utilisateur a demandé moins d'animations.
export function useMouvementReduit() {
  const [reduit, setReduit] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const suivre = () => setReduit(mq.matches);
    mq.addEventListener('change', suivre);
    return () => mq.removeEventListener('change', suivre);
  }, []);
  return reduit;
}

// Formate des secondes en « m:ss » lisible (ex. 4:05).
export function formaterDuree(secondes) {
  const s = Math.max(0, Math.ceil(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
