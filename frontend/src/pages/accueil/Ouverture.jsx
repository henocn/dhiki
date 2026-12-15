import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Tissage, { aleatoire } from '../../components/illustrations/Tissage.jsx';

/*
 * Ouverture de l'accueil : le ciel de Lomé au-dessus de la lagune, à l'heure où la personne arrive.
 * Matin, journée, soir ou nuit : la lumière et l'astre changent.
 */

const CIELS = {
  matin: {
    ciel: 'linear-gradient(180deg,#141a4a 0%,#2f3685 30%,#7d6bb5 58%,#ef9f86 82%,#fcd28f 100%)',
    eau: 'linear-gradient(180deg,#4a4593 0%,#232a6b 45%,#141a4a 100%)',
    astre: 'soleil',
    hauteur: 0,
    etoiles: 10,
  },
  jour: {
    ciel: 'linear-gradient(180deg,#141a4a 0%,#21358a 32%,#3a7bb3 62%,#8fd3c7 100%)',
    eau: 'linear-gradient(180deg,#2a8a8a 0%,#145467 40%,#0f2a4f 100%)',
    astre: 'soleil',
    hauteur: 0,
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
    hauteur: 0,
    etoiles: 46,
  },
};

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
      <g className="animate-rame motion-reduce:animate-none" style={{ transformOrigin: '60px 29px', transformBox: 'view-box' }}>
        <path d="M60 29 L71 35" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M50 4 L82 62" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// Soleil ou lune : disque tissé (trame kente discrète) avec un halo.
function Astre({ type, eclat = 0, duree = 1.6 }) {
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
      </defs>
      <circle cx="100" cy="100" r="100" fill="url(#astre-halo)" style={{ transformOrigin: 'center', transformBox: 'view-box', transform: `scale(${1.5 + eclat * 0.9})`, opacity: 0.55 + eclat * 0.45, transition: `transform ${duree}s ease-in-out, opacity ${duree}s ease-in-out` }} />
      <circle cx="100" cy="100" r="62" fill="url(#astre-coeur)" />
    </svg>
  );
}

// Reflet de l'astre dans l'eau : une lueur floue juste sous l'horizon, puis une traînée de petits éclats
// qui s'élargit en venant vers nous et scintille comme sur une eau légèrement ridée.
const ECLATS = (() => {
  const r = aleatoire(7);
  const n = 22;
  return Array.from({ length: n }, (_, i) => {
    const p = i / (n - 1);
    return {
      top: Math.pow(p, 1.35) * 92,
      largeur: (0.28 + p * 0.75) * (0.55 + r() * 0.6),
      decalage: (r() - 0.5) * (8 + p * 22),
      epaisseur: 1.5 + p * 2.5 + r(),
      opacite: (1 - p * 0.6) * (0.8 + r() * 0.2),
      duree: 2.4 + r() * 3,
      retard: r() * 5,
    };
  });
})();

function Reflet({ lune, intensite }) {
  const coeur = lune ? '238,240,250' : '255,214,130';
  const bord = lune ? '201,207,232' : '247,150,70';
  return (
    <div className="pointer-events-none absolute inset-y-0 left-(--astre-x) w-(--astre-taille) -translate-x-1/2 transition-opacity duration-[2000ms]" style={{ opacity: intensite }} aria-hidden="true">
      {/* Lueur miroir, écrasée et floue */}
      <div
        className="absolute top-0 left-1/2 h-[30%] w-[115%] -translate-x-1/2 blur-[10px]"
        style={{ background: `radial-gradient(ellipse 50% 100% at 50% 0%, rgba(${coeur},0.9), rgba(${bord},0.45) 45%, transparent 75%)` }}
      />
      {/* Éclats sur les rides de l'eau */}
      {ECLATS.map((e, i) => (
        <span
          key={i}
          className="absolute left-1/2 block rounded-full motion-reduce:!animate-none"
          style={{
            top: `${e.top}%`,
            width: `${e.largeur * 100}%`,
            height: e.epaisseur,
            marginLeft: `${e.decalage}%`,
            background: `linear-gradient(90deg, transparent, rgba(${bord},${e.opacite * 0.8}) 22%, rgba(${coeur},${e.opacite}) 50%, rgba(${bord},${e.opacite * 0.8}) 78%, transparent)`,
            animation: `miroite ${e.duree}s ease-in-out ${-e.retard}s infinite, scintille ${e.duree * 0.8}s ease-in-out ${-e.retard}s infinite`,
            transform: 'translateX(-50%)',
          }}
        />
      ))}
    </div>
  );
}

export default function Ouverture() {
  const { moment } = useMoment();
  const ciel = CIELS[moment];
  const lune = ciel.astre === 'lune';

  // Étoiles placées une fois pour toutes (positions stables d'un rendu à l'autre).
  const etoiles = useMemo(() => {
    const r = aleatoire(31);
    return Array.from({ length: 46 }, () => ({ x: r() * 100, y: r() * 92, t: 1 + r() * 2, d: r() * 4 }));
  }, []);

  const hauteur = ciel.hauteur;

  return (
    <section
      className="relative isolate flex min-h-[clamp(560px,100svh,780px)] flex-col overflow-hidden text-white lg:min-h-[min(100svh,920px)]"
      style={{ background: ciel.ciel, '--astre-x': '69%', '--astre-taille': 'clamp(85px, 12.5vw, 175px)' }}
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

      {/* Voile : assombrit tout l'arrière-plan (ciel, lagune, pirogue), et davantage derrière le titre, pour que le texte se lise bien */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 bottom-[31px] z-[25]"
        style={{ background: 'radial-gradient(ellipse 75% 70% at 22% 45%, rgba(8,10,38,0.74), rgba(8,10,38,0.42) 55%, transparent 90%), linear-gradient(rgba(8,10,38,0.36), rgba(8,10,38,0.36))' }}
        aria-hidden="true"
      />

      {/* Texte d'accueil : centré dans toute la hauteur du haut de page sur téléphone, au-dessus de la lagune sur ordinateur */}
      <div className={`ciel-texte conteneur pointer-events-none absolute inset-x-0 top-(--hauteur-entete) bottom-[31px] z-30 flex flex-col justify-center *:pointer-events-auto lg:bottom-[calc(31px+0.58*clamp(220px,38vh,380px))] lg:pt-20 lg:pb-0`}>
        <h1
          id="ouverture-titre"
          className="titre-affiche max-w-[16ch] animate-lever text-balance text-white"
          style={{ animationDelay: '100ms' }}
        >
          Ici, tu peux déposer ce qui pèse.
        </h1>
        <p className="mt-4 max-w-[52ch] animate-lever text-[clamp(0.95rem,1.15vw,1.05rem)] leading-relaxed text-white/85" style={{ animationDelay: '200ms' }}>
          Comprendre ce que tu ressens, souffler deux minutes, poser ta question à un·e psychologue.
        </p>
        <div className="mt-6 flex w-fit animate-lever flex-wrap items-center gap-x-6 gap-y-4" style={{ animationDelay: '300ms' }}>
          <Link to="/explorer" className="btn btn-gold">
            Explorer
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Scène : l'astre se couche sur la lagune, bordée de cocotiers */}
      <div className="relative mt-auto h-[clamp(190px,29vh,260px)] text-[#0a0c27] sm:h-[clamp(220px,38vh,380px)]">
        {/* Astre : son centre est posé sur l'horizon, à 42 % de la scène */}
        <div
          className="pointer-events-none absolute top-[42%] left-(--astre-x) z-10 size-(--astre-taille)"
          style={{
            transform: `translate(-50%, calc(-50% - ${hauteur} * var(--astre-taille)))`,
          }}
        >
          <span className="block size-full" style={{ filter: 'brightness(0.88) saturate(0.9)' }}>
            <Astre type={ciel.astre} />
          </span>
        </div>

        {/* Terre, cocotiers */}
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="pointer-events-none absolute bottom-[58%] left-0 z-20 h-[38px] w-full fill-current" aria-hidden="true">
          <path d="M0 60 L0 26 Q110 14 250 30 Q330 40 400 60 Z" />
          <path d="M1440 60 L1440 22 Q1350 16 1265 34 Q1215 44 1180 60 Z" />
        </svg>
        <Cocotier className="pointer-events-none absolute bottom-[calc(58%+14px)] left-[1%] z-20 h-[clamp(110px,14vw,190px)] fill-current" />
        <Cocotier className="pointer-events-none absolute bottom-[calc(58%+10px)] left-[8%] z-20 hidden h-[clamp(80px,9vw,130px)] -scale-x-100 fill-current sm:block" />
        <Cocotier className="pointer-events-none absolute right-[3%] bottom-[calc(58%+12px)] z-20 h-[clamp(110px,15vw,200px)] -scale-x-100 fill-current" />

        {/* Lagune */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[15] h-[58%] overflow-hidden" style={{ background: ciel.eau }} aria-hidden="true">
          <div className="absolute inset-x-0 top-0 h-px bg-white/25" />
          <Reflet lune={lune} intensite={lune ? 0.55 : 0.6 - ciel.hauteur * 0.6} />
          {/* La pirogue avance lentement sur la lagune ; au chargement elle est déjà au tiers du trajet */}
          <div className="absolute top-[22%] left-[24%] w-[clamp(70px,8vw,120px)] animate-traversee motion-reduce:animate-none" style={{ animationDelay: '-30s' }}>
            <div className="animate-flotte text-[#0a0c27] motion-reduce:animate-none">
              <Pirogue className="w-full fill-current" />
            </div>
          </div>
        </div>
      </div>

      <Tissage colonnes={40} rangees={1} taille={30} seed={11} anime className="relative z-20 block h-[31px] w-full" titre="Bande tissée aux couleurs du kente" />
    </section>
  );
}
