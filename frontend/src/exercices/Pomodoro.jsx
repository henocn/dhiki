import { Coffee, Flag, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { formaterDuree, useChrono } from '../components/parcours/minuteur.js';
import { POMODORO_FORMULES, POMODORO_PAUSES } from './data.js';

const GRAINS = 60;

/*
 * Minuteur de concentration (Pomodoro) : travail puis vraie pause.
 * Le temps est calculé à partir d'horodatages : il reste juste si l'onglet passe en arrière-plan.
 * Le titre de l'onglet affiche le temps restant ; tout s'arrête et se rétablit en quittant la page.
 */
export default function Pomodoro({ onTerminer }) {
  const [formule, setFormule] = useState(POMODORO_FORMULES[0]);
  const [mode, setMode] = useState('travail');
  const [actif, setActif] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [annonce, setAnnonce] = useState('');
  const [geste, setGeste] = useState(POMODORO_PAUSES[0]);
  const { ecoule, reinitialiser } = useChrono(actif, 500);
  const transition = useRef(false);
  const titreOrigine = useRef(typeof document !== 'undefined' ? document.title : '');

  const duree = (mode === 'travail' ? formule.travail : formule.pause) * 60;
  const restant = Math.max(0, duree - ecoule / 1000);
  const demarre = ecoule > 0 || actif;

  // Fin d'une phase : on s'arrête, on change de mode, et on le dit (sans son).
  useEffect(() => {
    if (restant > 0) {
      transition.current = false;
      return;
    }
    if (transition.current) return;
    transition.current = true;
    setActif(false);
    reinitialiser();
    if (mode === 'travail') {
      setSessions((s) => s + 1);
      setGeste(POMODORO_PAUSES[Math.floor(Math.random() * POMODORO_PAUSES.length)]);
      setMode('pause');
      setAnnonce('Session terminée. Place à la pause.');
    } else {
      setMode('travail');
      setAnnonce('Pause terminée. Prêt·e pour une nouvelle session ?');
    }
  }, [restant, mode, reinitialiser]);

  // Titre de l'onglet : temps restant tant que le minuteur tourne.
  useEffect(() => {
    const origine = titreOrigine.current;
    if (actif) document.title = `${formaterDuree(restant)} · ${mode === 'travail' ? 'Concentration' : 'Pause'}`;
    else document.title = origine;
  }, [actif, restant, mode]);
  useEffect(() => {
    const origine = titreOrigine.current;
    return () => {
      document.title = origine;
    };
  }, []);

  // Démarre ou met en pause.
  function basculer() {
    setAnnonce('');
    setActif((a) => !a);
  }

  // Remet la phase en cours au début.
  function reinitialiserPhase() {
    setActif(false);
    reinitialiser();
    setAnnonce('');
  }

  // Passe directement à la phase suivante.
  function passer() {
    setActif(false);
    reinitialiser();
    setMode((m) => (m === 'travail' ? 'pause' : 'travail'));
    setAnnonce('');
  }

  // Termine l'outil avec un résumé.
  function terminer() {
    setActif(false);
    onTerminer({
      titre: sessions ? 'Beau travail, et pense à te reposer.' : 'Merci d’avoir essayé.',
      texte: sessions
        ? `Tu as terminé ${sessions} session${sessions > 1 ? 's' : ''} de concentration, soit ${sessions * formule.travail} minutes. Ton cerveau a besoin des pauses autant que du travail.`
        : 'Même une session commencée compte. La prochaine fois, essaie une formule plus courte si 25 minutes te paraissent longues.',
    });
  }

  const progression = 1 - restant / duree;
  const remplis = Math.floor(progression * GRAINS + 0.0001);

  return (
    <div className="grid justify-items-center gap-8 text-center">
      {!demarre && mode === 'travail' && sessions === 0 && (
        <div className="grid justify-items-center gap-3">
          <p className="font-semibold text-white/70" id="formule-libelle">
            Concentration / pause, en minutes
          </p>
          <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-labelledby="formule-libelle">
            {POMODORO_FORMULES.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={formule.id === f.id}
                onClick={() => setFormule(f)}
                className={`min-h-11 rounded-full px-5 font-semibold transition-colors ${formule.id === f.id ? 'bg-white text-indigo-deep' : 'bg-white/8 text-white/80 hover:bg-white/14'}`}
              >
                {f.libelle}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="relative aspect-square w-[min(80vw,400px)]">
        <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden="true">
          {Array.from({ length: GRAINS }, (_, i) => (
            <rect
              key={i}
              x="197"
              y="8"
              width="6"
              height={i % 5 === 0 ? 22 : 14}
              rx="2"
              transform={`rotate(${(i * 360) / GRAINS} 200 200)`}
              fill={i < remplis ? (mode === 'travail' ? 'var(--gold)' : 'var(--lagoon)') : 'rgba(255,255,255,0.14)'}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span className="flex items-center gap-2 font-semibold text-white/70">
            {mode === 'pause' && <Coffee size={18} aria-hidden="true" />}
            {mode === 'travail' ? 'Concentration' : 'Pause'}
          </span>
          <span className="font-display text-[clamp(3.6rem,13vw,5.6rem)] leading-none font-semibold text-white tabular-nums" role="timer" aria-label={`Temps restant : ${formaterDuree(restant)}`}>
            {formaterDuree(restant)}
          </span>
          <span className="text-[0.95rem] text-white/55">{actif ? 'En cours' : demarre ? 'En pause' : 'Prêt·e'}</span>
        </div>
      </div>

      <p className="min-h-7 max-w-[44ch] text-[1.1rem] text-white/85" aria-live="polite">
        {annonce ? `${annonce} ${mode === 'pause' ? geste : ''}` : mode === 'travail' ? 'Une seule tâche. Téléphone retourné, notifications coupées.' : geste}
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-gold min-w-[170px]" onClick={basculer}>
          {actif ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {actif ? 'Pause' : demarre ? 'Reprendre' : mode === 'travail' ? 'Démarrer' : 'Lancer la pause'}
        </button>
        {demarre && (
          <button type="button" className="btn btn-sombre" onClick={reinitialiserPhase}>
            <RotateCcw size={18} aria-hidden="true" />
            Recommencer
          </button>
        )}
        <button type="button" className="btn btn-sombre" onClick={passer}>
          <SkipForward size={18} aria-hidden="true" />
          {mode === 'travail' ? 'Passer à la pause' : 'Passer la pause'}
        </button>
      </div>

      <div className="grid justify-items-center gap-3 border-t border-white/10 pt-6">
        {sessions > 0 && (
          <div className="flex items-center gap-3">
            <BandeTissee total={Math.max(4, sessions)} courant={sessions} sombre taille={20} className="w-[min(60vw,140px)]" libelle="Sessions terminées" />
            <span className="text-white/70">
              {sessions} session{sessions > 1 ? 's' : ''}
            </span>
          </div>
        )}
        <button type="button" className="btn btn-sombre btn-sm" onClick={terminer}>
          <Flag size={16} aria-hidden="true" />
          J’ai fini pour aujourd’hui
        </button>
      </div>
    </div>
  );
}
