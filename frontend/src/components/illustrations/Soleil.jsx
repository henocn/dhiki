import { useEffect, useRef, useState } from 'react';

const RESPIRATION = [
  { label: 'Inspire', dur: 4, echelle: 1 },
  { label: 'Garde', dur: 2, echelle: 1 },
  { label: 'Expire', dur: 6, echelle: 0.62 },
];
const CYCLES = 2;

/*
 * Soleil qui respire : pièce centrale de l'accueil.
 * Au repos il respire lentement ; un clic lance deux respirations guidées (texte + compte à rebours,
 * lisibles même quand les animations sont réduites).
 */
export default function Soleil({ className = '' }) {
  const [guide, setGuide] = useState(null);
  const minuteur = useRef(null);

  useEffect(() => () => clearTimeout(minuteur.current), []);

  // Démarre une courte séance guidée, ou l'arrête si elle est en cours.
  function basculer() {
    clearTimeout(minuteur.current);
    if (guide) {
      setGuide(null);
      return;
    }
    let cycle = 0;
    let phase = 0;
    let restant = RESPIRATION[0].dur;
    setGuide({ phase, restant, fini: false });
    const tic = () => {
      restant -= 1;
      if (restant <= 0) {
        phase += 1;
        if (phase >= RESPIRATION.length) {
          phase = 0;
          cycle += 1;
        }
        if (cycle >= CYCLES) {
          setGuide({ phase: 0, restant: 0, fini: true });
          minuteur.current = setTimeout(() => setGuide(null), 3200);
          return;
        }
        restant = RESPIRATION[phase].dur;
      }
      setGuide({ phase, restant, fini: false });
      minuteur.current = setTimeout(tic, 1000);
    };
    minuteur.current = setTimeout(tic, 1000);
  }

  const phase = guide && !guide.fini ? RESPIRATION[guide.phase] : null;
  const style = phase ? { transform: `scale(${phase.echelle})`, transition: `transform ${phase.dur}s cubic-bezier(0.45,0,0.55,1)` } : undefined;

  return (
    <div className={`relative aspect-square ${className}`}>
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="soleil-coeur" cx="42%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#ffe29a" />
            <stop offset="55%" stopColor="#f2b33d" />
            <stop offset="100%" stopColor="#e08a1e" />
          </radialGradient>
          <clipPath id="soleil-clip">
            <circle cx="200" cy="200" r="96" />
          </clipPath>
          <radialGradient id="soleil-halo" r="50%">
            <stop offset="0%" stopColor="#f2b33d" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f2b33d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="200" cy="200" r="200" fill="url(#soleil-halo)" />

        <g className="origin-center animate-tourne motion-reduce:animate-none" style={{ transformBox: 'view-box' }}>
          {Array.from({ length: 36 }, (_, i) => (
            <line
              key={i}
              x1="200"
              y1={i % 3 === 0 ? 14 : 26}
              x2="200"
              y2="44"
              stroke="#f2b33d"
              strokeWidth={i % 3 === 0 ? 3 : 1.6}
              strokeLinecap="round"
              opacity={i % 3 === 0 ? 0.9 : 0.45}
              transform={`rotate(${i * 10} 200 200)`}
            />
          ))}
        </g>

        <g style={{ transformBox: 'view-box', transformOrigin: 'center', ...style }} className={guide ? '' : 'animate-respire motion-reduce:animate-none'}>
          <circle cx="200" cy="200" r="138" fill="none" stroke="#f2b33d" strokeOpacity="0.25" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="118" fill="#f2b33d" fillOpacity="0.12" />
          <circle cx="200" cy="200" r="96" fill="url(#soleil-coeur)" />
          {/* Trame tissée discrète dans le cœur du soleil */}
          <g opacity="0.18" clipPath="url(#soleil-clip)">
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={104} y={110 + i * 20} width="192" height="7" fill="#7a3d06" />
            ))}
          </g>
        </g>
      </svg>

      <button
        type="button"
        onClick={basculer}
        className="absolute inset-[28%] flex cursor-pointer flex-col items-center justify-center rounded-full text-center text-[#2a1703] focus-visible:outline-white"
        aria-label={guide ? 'Arrêter la respiration guidée' : 'Respirer avec le soleil pendant 20 secondes'}
      >
        <span aria-live="polite" className="font-display">
          {guide?.fini ? (
            <span className="block text-[1.15rem] font-semibold">Merci d’avoir pris ce temps.</span>
          ) : phase ? (
            <>
              <span className="block text-[1.5rem] font-semibold">{phase.label}</span>
              <span className="block text-[2.6rem] leading-none font-extrabold tabular-nums">{guide.restant}</span>
            </>
          ) : (
            <>
              <span className="block text-[1.05rem] leading-tight font-semibold">Touche-moi</span>
              <span className="block text-[0.9rem] font-medium opacity-80">et respire 20 secondes</span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}
