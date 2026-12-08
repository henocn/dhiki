import { useCallback, useEffect, useRef, useState } from 'react';

const BLOCS = 'p, h2, h3, h4, li, blockquote';
const LONGUEUR_MAX = 220;

// Indique si le navigateur sait lire un texte à voix haute.
export function lectureVocaleDisponible() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

// Choisit une voix française (fr-FR de préférence), ou null pour laisser le navigateur décider.
function voixFrancaise() {
  const voix = window.speechSynthesis.getVoices();
  return voix.find((v) => v.lang === 'fr-FR' && v.localService) ?? voix.find((v) => v.lang === 'fr-FR') ?? voix.find((v) => v.lang?.toLowerCase().startsWith('fr')) ?? null;
}

// Coupe un texte en morceaux courts, phrase par phrase (certains navigateurs coupent les longues lectures).
function decouper(texte) {
  const phrases = texte.replace(/\s+/g, ' ').trim().match(/[^.!?…]+[.!?…]*\s*/g) ?? [];
  const morceaux = [];
  let courant = '';
  phrases.forEach((p) => {
    if ((courant + p).length > LONGUEUR_MAX && courant) {
      morceaux.push(courant.trim());
      courant = '';
    }
    courant += p;
  });
  if (courant.trim()) morceaux.push(courant.trim());
  return morceaux;
}

// Liste les blocs à lire dans le corps de l'article, sans doublon (un <p> dans un <li> n'est lu qu'une fois).
function blocsDe(conteneur) {
  const tous = [...conteneur.querySelectorAll(BLOCS)];
  return tous.filter((el) => !tous.some((autre) => autre !== el && autre.contains(el)));
}

/*
 * Lecture à voix haute d'un article (Web Speech API), bloc par bloc.
 * Le bloc en cours reçoit l'attribut data-lecture (pour le surligner) et reste visible à l'écran.
 * La lecture s'arrête quand on quitte la page.
 */
export function useLectureVocale(conteneur, intro = []) {
  const [etat, setEtat] = useState('arret');
  const session = useRef(0);
  const blocCourant = useRef(null);

  // Retire le surlignage du bloc en cours.
  const effacerSurlignage = useCallback(() => {
    blocCourant.current?.removeAttribute('data-lecture');
    blocCourant.current = null;
  }, []);

  // Arrête complètement la lecture.
  const arreter = useCallback(() => {
    session.current += 1;
    if (lectureVocaleDisponible()) window.speechSynthesis.cancel();
    effacerSurlignage();
    setEtat('arret');
  }, [effacerSurlignage]);

  // Démarre la lecture depuis le début.
  const lire = useCallback(() => {
    if (!lectureVocaleDisponible() || !conteneur.current) return;
    const synthese = window.speechSynthesis;
    synthese.cancel();
    const maSession = ++session.current;
    const segments = [
      ...intro.filter(Boolean).flatMap((texte) => decouper(texte).map((t) => ({ texte: t, el: null }))),
      ...blocsDe(conteneur.current).flatMap((el) => decouper(el.textContent).map((t) => ({ texte: t, el }))),
    ];
    const voix = voixFrancaise();
    let index = 0;

    // Lit le segment suivant, puis s'enchaîne tout seul.
    const suivant = () => {
      if (maSession !== session.current) return;
      if (index >= segments.length) {
        effacerSurlignage();
        setEtat('arret');
        return;
      }
      const { texte, el } = segments[index++];
      if (el !== blocCourant.current) {
        effacerSurlignage();
        if (el) {
          el.setAttribute('data-lecture', '');
          blocCourant.current = el;
          const zone = el.getBoundingClientRect();
          if (zone.top < 120 || zone.bottom > window.innerHeight - 120) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      const enonce = new SpeechSynthesisUtterance(texte);
      enonce.lang = 'fr-FR';
      if (voix) enonce.voice = voix;
      enonce.rate = 0.98;
      enonce.onend = suivant;
      enonce.onerror = (e) => {
        if (maSession !== session.current || e.error === 'interrupted' || e.error === 'canceled') return;
        effacerSurlignage();
        setEtat('arret');
      };
      synthese.speak(enonce);
    };

    setEtat('lecture');
    suivant();
  }, [conteneur, intro, effacerSurlignage]);

  // Met la lecture en pause.
  const pause = useCallback(() => {
    window.speechSynthesis?.pause();
    setEtat('pause');
  }, []);

  // Reprend la lecture là où elle s'était arrêtée.
  const reprendre = useCallback(() => {
    window.speechSynthesis?.resume();
    setEtat('lecture');
  }, []);

  useEffect(() => {
    if (!lectureVocaleDisponible()) return undefined;
    // Charge la liste des voix (asynchrone sur certains navigateurs).
    const charger = () => window.speechSynthesis.getVoices();
    charger();
    window.speechSynthesis.addEventListener?.('voiceschanged', charger);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', charger);
      session.current += 1;
      window.speechSynthesis.cancel();
    };
  }, []);

  return { disponible: lectureVocaleDisponible(), etat, lire, pause, reprendre, arreter };
}
