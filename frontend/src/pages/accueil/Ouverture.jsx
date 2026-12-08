import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Tissage, { aleatoire } from '../../components/illustrations/Tissage.jsx';

/*
 * Ouverture de l'accueil : le ciel de Lomé au-dessus de la lagune, à l'heure où la personne arrive.
 * Matin, journée, soir ou nuit : la lumière et l'astre changent.
 * Toucher l'astre lance deux respirations : il se lève à l'inspiration et redescend vers l'eau à l'expiration.
 */

const CIELS = {
  matin: {
    ciel: 'linear-gradient(180deg,#141a4a 0%,#2f3685 30%,#7d6bb5 58%,#ef9f86 82%,#fcd28f 100%)',
    eau: 'linear-gradient(180deg,#4a4593 0%,#232a6b 45%,#141a4a 100%)',
    astre: 'soleil',
    hauteur: 0.12,
    etoiles: 10,
  },
  jour: {
    ciel: 'linear-gradient(180deg,#141a4a 0%,#21358a 32%,#3a7bb3 62%,#8fd3c7 100%)',
    eau: 'linear-gradient(180deg,#2a8a8a 0%,#145467 40%,#0f2a4f 100%)',
    astre: 'soleil',
    hauteur: 0.3,
    etoiles: 0,
  },
  soir: {
    ciel: 'linear-gradient(180deg,#141a4a 0%,#3a2a6c 30%,#9b4468 60%,#ee8448 84%,#f7c46b 100%)',
    eau: 'linear-gradient(180deg,#6b3a5e 0%,#2c1f4f 40%,#120f33 100%)',
    astre: 'soleil',
    hauteur: 0,
    etoiles: 14,
  },
  nuit: {
    ciel: 'linear-gradient(180deg,#060820 0%,#0c1240 45%,#18215e 78%,#28348a 100%)',
    eau: 'linear-gradient(180deg,#1b2466 0%,#0e1442 40%,#060820 100%)',
    astre: 'lune',
    hauteur: 0.45,
    etoiles: 46,
  },
};

const RESPIRATION = [
  { label: 'Inspire', dur: 4, monte: 1 },
  { label: 'Garde', dur: 2, monte: 1 },
  { label: 'Expire', dur: 6, monte: 0 },
];
const CYCLES = 2;

// Moment de la journée selon l'heure locale (ou ?ciel=matin|jour|soir|nuit pour le tester).
function useMoment() {
  const [params] = useSearchParams();
  const force = params.get('ciel');
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const h = maintenant.getHours();
  const moment = CIELS[force] ? force : h >= 5 && h < 10 ? 'matin' : h >= 10 && h < 17 ? 'jour' : h >= 17 && h < 21 ? 'soir' : 'nuit';
  return { moment };
}

// Respiration guidée en deux cycles ; renvoie l'état courant et la fonction pour démarrer / arrêter.
function useRespiration() {
  const [guide, setGuide] = useState(null);
  const minuteur = useRef(null);
  useEffect(() => () => clearTimeout(minuteur.current), []);

  function basculer() {
    clearTimeout(minuteur.current);
    if (guide) return setGuide(null);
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
          minuteur.current = setTimeout(() => setGuide(null), 3500);
          return;
        }
        restant = RESPIRATION[phase].dur;
      }
      setGuide({ phase, restant, fini: false });
      minuteur.current = setTimeout(tic, 1000);
    };
    minuteur.current = setTimeout(tic, 1000);
    return undefined;
  }
  const phase = guide && !guide.fini ? RESPIRATION[guide.phase] : null;
  return { guide, phase, basculer };
}

// Cocotier de la plage de Lomé, en silhouette (pied du tronc en bas au centre).
function Cocotier({ className, style }) {
  return (
    <svg viewBox="0 0 124 200" className={className} style={style} aria-hidden="true">
      <path d="M55 200 C53 150 49 104 63 52 L70 54 C58 104 61 150 64 200 Z" />
      <path d="M67 50 C41 30 16 40 2 64 C20 49 42 45 67 55 Z" />
      <path d="M67 50 C51 20 31 9 12 13 C32 22 49 34 65 53 Z" />
      <path d="M67 50 C71 19 86 5 106 3 C91 18 79 33 69 53 Z" />
      <path d="M67 50 C93 33 113 42 122 66 C105 51 89 48 68 55 Z" />
      <path d="M67 51 C60 62 47 85 41 102 C53 83 63 67 69 55 Z" />
      <path d="M67 51 C79 64 93 83 97 100 C85 83 75 67 66 55 Z" />
      <circle cx="64" cy="58" r="3.5" />
      <circle cx="71" cy="59" r="3.5" />
    </svg>
  );
}

// Pirogue de pêcheur sur la lagune, qui flotte doucement.
function Pirogue({ className }) {
  return (
    <svg viewBox="0 0 120 64" className={className} aria-hidden="true">
      <path d="M2 46 Q60 60 118 46 L109 53 Q60 64 11 53 Z" />
      <path d="M58 45 L60 25 L63 45 Z" />
      <circle cx="60.5" cy="19" r="4.2" />
      <path d="M60 29 L71 35" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M50 4 L82 62" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// Soleil ou lune : disque tissé (trame kente discrète) avec un halo.
function Astre({ type }) {
  const soleil = type === 'soleil';
  return (
    <svg viewBox="0 0 200 200" className="size-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="astre-coeur" cx="40%" cy="35%" r="75%">
          {soleil ? (
            <>
              <stop offset="0%" stopColor="#fff0bf" />
              <stop offset="50%" stopColor="#f7bd48" />
              <stop offset="100%" stopColor="#e67e22" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#fffaf0" />
              <stop offset="60%" stopColor="#ece3cb" />
              <stop offset="100%" stopColor="#c9bfa6" />
            </>
          )}
        </radialGradient>
        <radialGradient id="astre-halo" r="50%">
          <stop offset="0%" stopColor={soleil ? '#ffc65a' : '#dfe6ff'} stopOpacity={soleil ? 0.55 : 0.28} />
          <stop offset="100%" stopColor={soleil ? '#ffc65a' : '#dfe6ff'} stopOpacity="0" />
        </radialGradient>
        <clipPath id="astre-clip">
          <circle cx="100" cy="100" r="62" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="100" fill="url(#astre-halo)" transform="scale(1.9)" style={{ transformOrigin: 'center', transformBox: 'view-box' }} />
      <circle cx="100" cy="100" r="62" fill="url(#astre-coeur)" />
      <g clipPath="url(#astre-clip)" opacity={soleil ? 0.16 : 0.08}>
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x="30" y={42 + i * 14} width="140" height="5" fill={soleil ? '#8a3c04' : '#5b5340'} />
        ))}
      </g>
    </svg>
  );
}

// Reflet de l'astre dans l'eau : des bandes tissées qui miroitent.
const BANDES = [
  { l: 0.92, h: 7, c: ['#f7bd48', '#f7bd48', '#e8632f'] },
  { l: 0.74, h: 6, c: ['#f7bd48', '#e8632f'] },
  { l: 0.6, h: 6, c: ['#ffd98a', '#f7bd48', '#f7bd48'] },
  { l: 0.46, h: 5, c: ['#e8632f', '#f7bd48'] },
  { l: 0.34, h: 4, c: ['#f7bd48'] },
  { l: 0.22, h: 4, c: ['#ffd98a', '#e8632f'] },
  { l: 0.12, h: 3, c: ['#f7bd48'] },
];

function Reflet({ lune, intensite }) {
  return (
    <div className="absolute top-[6px] left-(--astre-x) w-(--astre-taille) -translate-x-1/2 transition-opacity duration-[2000ms]" style={{ opacity: intensite }} aria-hidden="true">
      {BANDES.map((b, i) => (
        <div
          key={i}
          className="absolute left-1/2 flex animate-miroite overflow-hidden rounded-full motion-reduce:animate-none"
          style={{
            top: `${i * 15 + i * i * 2}px`,
            width: `${b.l * 100}%`,
            height: b.h,
            opacity: 0.85 - i * 0.09,
            animationDelay: `${-i * 0.7}s`,
            transform: 'translateX(-50%)',
          }}
        >
          {b.c.map((c, j) => (
            <span key={j} className="h-full flex-1" style={{ background: lune ? (j % 2 ? '#c9cfe8' : '#eef0fa') : c }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Ouverture() {
  const { moment } = useMoment();
  const ciel = CIELS[moment];
  const { guide, phase, basculer } = useRespiration();
  const lune = ciel.astre === 'lune';

  // Étoiles placées une fois pour toutes (positions stables d'un rendu à l'autre).
  const etoiles = useMemo(() => {
    const r = aleatoire(31);
    return Array.from({ length: 46 }, () => ({ x: r() * 100, y: r() * 92, t: 1 + r() * 2, d: r() * 4 }));
  }, []);

  // Position de l'astre : au repos selon l'heure, plus haut pendant l'inspiration.
  const monte = phase ? phase.monte : 0;
  const hauteur = ciel.hauteur + monte * 0.5;
  const enRespiration = Boolean(guide);

  return (
    <section
      className="relative isolate flex flex-col overflow-hidden text-white lg:min-h-[min(100svh,920px)]"
      style={{ background: ciel.ciel, '--astre-x': '69%', '--astre-taille': 'clamp(150px, 25vw, 340px)' }}
      aria-labelledby="ouverture-titre"
    >
      {/* Étoiles */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%]" aria-hidden="true">
        {etoiles.slice(0, ciel.etoiles).map((e, i) => (
          <span
            key={i}
            className="absolute animate-scintille rounded-full bg-white motion-reduce:animate-none"
            style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.t, height: e.t, animationDelay: `${-e.d}s` }}
          />
        ))}
      </div>

      {/* Texte d'accueil */}
      <div className={`conteneur relative z-30 pt-[calc(var(--hauteur-entete)+clamp(1.75rem,6vh,4.5rem))] transition-opacity duration-700 ${enRespiration ? 'opacity-30' : ''}`}>
        <h1
          id="ouverture-titre"
          className="max-w-[13ch] animate-lever text-[clamp(2.6rem,5.8vw,4.9rem)] leading-[1.04] font-semibold tracking-[-0.012em] text-white"
          style={{ animationDelay: '100ms' }}
        >
          Ici, tu peux déposer ce qui pèse.
        </h1>
        <p className="mt-6 max-w-[42ch] animate-lever text-[clamp(1.05rem,1.5vw,1.22rem)] leading-relaxed text-white/75" style={{ animationDelay: '200ms' }}>
          Comprendre ce que tu ressens, souffler deux minutes, poser ta question à un·e psychologue. Sans compte, sans donner ton nom.
        </p>
        <div className="mt-8 flex animate-lever flex-wrap items-center gap-x-6 gap-y-4" style={{ animationDelay: '300ms' }}>
          <Link to="/faire-le-point" className="btn btn-gold text-[1.05rem]">
            Faire le point · 2 min
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          {moment === 'nuit' ? (
            <Link to="/exercices/respiration-sommeil" className="lien-clair">
              Un exercice pour t’endormir
            </Link>
          ) : (
            <Link to="/explorer" className="lien-clair">
              ou juste lire, sans rien dire
            </Link>
          )}
        </div>
      </div>

      {/* Scène : l'astre se couche sur la lagune, bordée de cocotiers */}
      <div className="relative mt-auto h-[clamp(250px,40vh,400px)] text-[#0a0c27]">
        {/* Astre (bouton) : son centre est posé sur l'horizon, à 42 % de la scène */}
        <button
          type="button"
          onClick={basculer}
          className="group absolute top-[42%] left-(--astre-x) z-10 size-(--astre-taille) cursor-pointer rounded-full focus-visible:outline-offset-8"
          style={{
            transform: `translate(-50%, calc(-50% - ${hauteur} * var(--astre-taille)))`,
            transition: `transform ${phase ? phase.dur : 1.6}s cubic-bezier(0.45,0,0.55,1)`,
          }}
          aria-label={guide ? 'Arrêter la respiration' : `Respirer avec ${lune ? 'la lune' : 'le soleil'} pendant 20 secondes`}
        >
          <span className="block size-full transition-transform duration-500 group-hover:scale-[1.04]">
            <Astre type={ciel.astre} />
          </span>
        </button>

        {/* Consigne de respiration, au-dessus de l'astre */}
        <div
          className="pointer-events-none absolute left-(--astre-x) z-20 w-[16rem] -translate-x-1/2 text-center"
          style={{ bottom: `calc(58% + ${ciel.hauteur + 0.5 + 0.38} * var(--astre-taille))` }}
          aria-live="polite"
        >
          {guide?.fini ? (
            <p className="animate-fondu font-quote text-[1.7rem] italic">Merci d’avoir pris ce temps.</p>
          ) : phase ? (
            <p className="animate-fondu font-display text-[1.6rem] font-semibold">
              {phase.label} <span className="tabular-nums opacity-70">{guide.restant}</span>
            </p>
          ) : null}
        </div>

        {/* Annotation à la main : invitation à toucher l'astre */}
        {!guide && (
          <div className="pointer-events-none absolute right-[calc(100%-var(--astre-x)+var(--astre-taille)*0.42)] bottom-[calc(58%+var(--astre-taille)*0.18)] z-20 hidden animate-fondu items-end gap-1 text-white/90 sm:flex" style={{ animationDelay: '900ms' }}>
            <span className="max-w-[11rem] text-right font-quote text-[1.35rem] leading-tight italic">touche-{lune ? 'la' : 'le'}, et respire avec {lune ? 'elle' : 'lui'}</span>
            <svg viewBox="0 0 60 40" className="mb-[-14px] h-10 w-14 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M2 8 C 22 2, 44 10, 54 32" />
              <path d="M45 27 L 54 33 L 57 22" />
            </svg>
          </div>
        )}

        {/* Terre, cocotiers */}
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="absolute bottom-[58%] left-0 z-20 h-[38px] w-full fill-current" aria-hidden="true">
          <path d="M0 60 L0 26 Q110 14 250 30 Q330 40 400 60 Z" />
          <path d="M1440 60 L1440 22 Q1350 16 1265 34 Q1215 44 1180 60 Z" />
        </svg>
        <Cocotier className="absolute bottom-[calc(58%+14px)] left-[1%] z-20 h-[clamp(110px,14vw,190px)] fill-current" />
        <Cocotier className="absolute bottom-[calc(58%+10px)] left-[8%] z-20 hidden h-[clamp(80px,9vw,130px)] -scale-x-100 fill-current sm:block" />
        <Cocotier className="absolute right-[3%] bottom-[calc(58%+12px)] z-20 h-[clamp(110px,15vw,200px)] -scale-x-100 fill-current" />

        {/* Lagune */}
        <div className="absolute inset-x-0 bottom-0 z-[15] h-[58%] overflow-hidden" style={{ background: ciel.eau }} aria-hidden="true">
          <div className="absolute inset-x-0 top-0 h-px bg-white/25" />
          <Reflet lune={lune} intensite={lune ? 0.55 : 0.6 + monte * 0.4 - ciel.hauteur * 0.6} />
          <div className="absolute top-[22%] left-[24%] w-[clamp(70px,8vw,120px)] animate-flotte text-[#0a0c27] motion-reduce:animate-none">
            <Pirogue className="w-full fill-current" />
          </div>
        </div>
      </div>

      <Tissage colonnes={40} rangees={2} taille={30} seed={11} anime className="relative z-20 block h-[62px] w-full" titre="Bande tissée aux couleurs du kente" />
    </section>
  );
}
