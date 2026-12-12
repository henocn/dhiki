import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useChrono } from '../components/parcours/minuteur.js';
import { SCAN_SECONDES, SCAN_SILHOUETTE, SCAN_ZONES } from './data.js';

// Formes de la silhouette (viewBox 200 × 400), regroupées par zone.
const FORMES = {
  tete: [<circle key="t" cx="100" cy="46" r="30" />],
  epaules: [<rect key="c" x="88" y="74" width="24" height="18" rx="6" />, <rect key="e" x="46" y="88" width="108" height="24" rx="12" />],
  poitrine: [<rect key="p" x="60" y="116" width="80" height="62" rx="16" />],
  ventre: [<rect key="v" x="64" y="182" width="72" height="52" rx="16" />],
  bras: [<rect key="g" x="24" y="98" width="22" height="146" rx="11" transform="rotate(6 35 98)" />, <rect key="d" x="154" y="98" width="22" height="146" rx="11" transform="rotate(-6 165 98)" />],
  jambes: [<rect key="g" x="66" y="240" width="30" height="150" rx="14" />, <rect key="d" x="104" y="240" width="30" height="150" rx="14" />],
};

// Silhouette abstraite : la zone en cours s'éclaire en or, les zones parcourues restent claires.
function Silhouette({ zone }) {
  return (
    <svg viewBox="0 0 200 400" className="h-[min(46vh,380px)] w-auto" aria-hidden="true">
      <defs>
        <filter id="scan-lueur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      {SCAN_SILHOUETTE.map((partie, i) => (
        <g key={partie}>
          <g fill="white" opacity={i < zone ? 0.34 : 0.12}>
            {FORMES[partie]}
          </g>
          <g fill="var(--gold)" filter="url(#scan-lueur)" className="transition-opacity duration-700" opacity={i === zone ? 0.7 : 0}>
            {FORMES[partie]}
          </g>
          <g fill="var(--gold)" className="transition-opacity duration-700" opacity={i === zone ? 1 : 0}>
            {FORMES[partie]}
          </g>
        </g>
      ))}
    </svg>
  );
}

/*
 * Scan corporel : chaque zone dure SCAN_SECONDES puis passe seule à la suivante.
 * Le minuteur se fonde sur l'horloge (juste en arrière-plan) et s'arrête en quittant la page.
 */
export default function Scan({ exercice, onTerminer }) {
  const [zone, setZone] = useState(0);
  // L'exercice attend qu'on appuie sur « Commencer » avant de lancer le minuteur.
  const [demarre, setDemarre] = useState(false);
  const [enPause, setEnPause] = useState(true);
  const { ecoule, reinitialiser } = useChrono(!enPause, 250);
  const fini = useRef(false);

  // Va à une zone donnée ; au-delà de la dernière, l'exercice se termine.
  const allerA = useCallback(
    (cible) => {
      if (cible >= SCAN_ZONES.length) {
        if (fini.current) return;
        fini.current = true;
        onTerminer({
          titre: 'Ton corps a été entendu.',
          texte: 'Tu as parcouru ton corps de la tête aux pieds. Remarque les zones plus détendues qu’au début : c’est toi qui as fait ça.',
        });
        return;
      }
      setZone(Math.max(0, cible));
      reinitialiser();
    },
    [onTerminer, reinitialiser],
  );

  useEffect(() => {
    if (ecoule >= SCAN_SECONDES * 1000) allerA(zone + 1);
  }, [ecoule, zone, allerA]);

  const z = SCAN_ZONES[zone];
  const restant = Math.max(0, Math.ceil(SCAN_SECONDES - ecoule / 1000));
  const progression = Math.min(1, ecoule / (SCAN_SECONDES * 1000));

  return (
    <div className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
      <div className="flex justify-center">
        <Silhouette zone={zone} />
      </div>

      <div className="grid gap-6">
        <p className="font-semibold text-white/60">
          {exercice.titre} · zone {zone + 1} sur {SCAN_ZONES.length}
        </p>
        <p className="sr-only" aria-live="polite">{`Zone ${zone + 1} : ${z.label}`}</p>
        <div key={zone} className="grid animate-fondu gap-4">
          <h2 className="text-[clamp(2rem,5vw,3.2rem)] leading-[1.05] font-semibold text-white">
            {z.label}
          </h2>
          <p className="max-w-[52ch] text-[1.15rem] leading-relaxed text-white/80">{z.instruction}</p>
        </div>

        <div className="grid max-w-[420px] gap-2">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-[2.6rem] leading-none font-semibold text-white tabular-nums" aria-hidden="true">
              {restant}
              <span className="ml-1 text-[1rem] font-semibold text-white/55">s</span>
            </span>
            <span className="text-[0.95rem] text-white/60">{!demarre ? 'Prêt·e quand tu veux' : enPause ? 'En pause' : 'Respire tranquillement'}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/12" aria-hidden="true">
            <div className="h-full origin-left rounded-full bg-gold" style={{ transform: `scaleX(${progression})` }} />
          </div>
          <span className="sr-only" role="timer">
            {enPause ? 'En pause' : `Environ ${restant} secondes sur cette zone`}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-gold min-w-[150px]"
            onClick={() => {
              setDemarre(true);
              setEnPause((p) => (demarre ? !p : false));
            }}
          >
            {enPause ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
            {!demarre ? 'Commencer' : enPause ? 'Reprendre' : 'Pause'}
          </button>
          {zone > 0 && (
            <button type="button" className="btn btn-sombre" onClick={() => allerA(zone - 1)}>
              <ArrowLeft size={18} aria-hidden="true" />
              Zone précédente
            </button>
          )}
          <button type="button" className="btn btn-sombre" onClick={() => allerA(zone + 1)}>
            {zone === SCAN_ZONES.length - 1 ? 'Terminer' : 'Zone suivante'}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
