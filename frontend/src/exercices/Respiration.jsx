import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { useChrono } from '../components/parcours/minuteur.js';
import { MEDIAS } from '../content/medias.js';

const PETIT = 0.58;
const GRAND = 1;
const PREPARATION = 3;
const GRAINS = 36;

// Taille visée par une phase : on grandit en inspirant, on rétrécit en expirant, on se pose sinon.
function ciblesDes(phases) {
  const cibles = [];
  phases.forEach((p, i) => {
    const l = p.label.toLowerCase();
    if (l.includes('inspir')) cibles[i] = GRAND;
    else if (l.includes('expir')) cibles[i] = PETIT;
    else cibles[i] = i === 0 ? PETIT : cibles[i - 1];
  });
  return cibles;
}

// Situe le moment présent dans la séance à partir du temps écoulé (en secondes).
function situer(secondes, phases, cycles) {
  if (secondes < PREPARATION) return { preparation: true, restant: PREPARATION - secondes };
  const t = secondes - PREPARATION;
  const dureeCycle = phases.reduce((s, p) => s + p.dur, 0);
  if (t >= dureeCycle * cycles) return { fini: true };
  const cycle = Math.floor(t / dureeCycle);
  let decalage = t - cycle * dureeCycle;
  let phase = 0;
  while (decalage >= phases[phase].dur) {
    decalage -= phases[phase].dur;
    phase += 1;
  }
  return { cycle, phase, restant: phases[phase].dur - decalage, progression: decalage / phases[phase].dur };
}

// Bouton de son d'ambiance, affiché seulement si le fichier audio existe vraiment. Jamais de lecture automatique.
function SonAmbiance({ enCours }) {
  const audio = useRef(null);
  const [disponible, setDisponible] = useState(false);
  const [joue, setJoue] = useState(false);

  useEffect(() => {
    const controleur = new AbortController();
    fetch(MEDIAS.respirationAmbiance.src, { method: 'HEAD', signal: controleur.signal })
      .then((r) => setDisponible(r.ok && (r.headers.get('content-type') ?? '').startsWith('audio')))
      .catch(() => {});
    return () => controleur.abort();
  }, []);

  useEffect(() => {
    if (!enCours && joue) {
      audio.current?.pause();
      setJoue(false);
    }
  }, [enCours, joue]);

  // Lance ou coupe le son d'ambiance.
  function basculer() {
    const el = audio.current;
    if (!el) return;
    if (joue) {
      el.pause();
      setJoue(false);
    } else {
      el.volume = 0.45;
      el.play()
        .then(() => setJoue(true))
        .catch(() => setDisponible(false));
    }
  }

  if (!disponible) return null;
  return (
    <>
      <audio ref={audio} src={MEDIAS.respirationAmbiance.src} loop preload="none" onError={() => setDisponible(false)} />
      <button type="button" className="btn btn-sombre" onClick={basculer} aria-pressed={joue}>
        {joue ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
        {joue ? 'Couper le son' : 'Son d’ambiance'}
      </button>
    </>
  );
}

/*
 * Respiration guidée : le soleil grandit et rétrécit exactement sur la durée de chaque phase (config.phases),
 * une couronne de grains kente se remplit pendant la phase, et chaque cycle terminé tisse un carré.
 * Le compte à rebours reste lisible en texte quand les animations sont réduites.
 */
export default function Respiration({ exercice, onTerminer }) {
  const { phases = [], cycles = 4, sousTitre } = exercice.config ?? {};
  const [actif, setActif] = useState(true);
  const { ecoule, reinitialiser } = useChrono(actif, 100);
  const cibles = useMemo(() => ciblesDes(phases), [phases]);
  const etat = phases.length ? situer(ecoule / 1000, phases, cycles) : { fini: true };
  const termine = useRef(false);

  useEffect(() => {
    if (!etat.fini || termine.current) return;
    termine.current = true;
    setActif(false);
    onTerminer({
      titre: 'Ton souffle a ralenti.',
      texte: `Tu as respiré ${cycles} cycle${cycles > 1 ? 's' : ''} complets. Ton corps a reçu le signal qu’il peut se calmer.`,
    });
  }, [etat.fini, cycles, onTerminer]);

  // Recommence la séance depuis la préparation.
  function recommencer() {
    reinitialiser();
    setActif(true);
  }

  if (!phases.length) return <p className="text-white/80">Cet exercice n’est pas encore configuré.</p>;
  if (etat.fini) return null;

  const phase = etat.preparation ? null : phases[etat.phase];
  const cible = etat.preparation ? PETIT : cibles[etat.phase];
  const precedente = etat.preparation ? PETIT : etat.phase === 0 ? (etat.cycle === 0 ? PETIT : cibles[phases.length - 1]) : cibles[etat.phase - 1];
  // En pause, le soleil se fige à sa taille du moment (interpolation douce).
  const adoucie = 0.5 - Math.cos(Math.PI * (etat.progression ?? 0)) / 2;
  const echelle = actif ? cible : precedente + (cible - precedente) * adoucie;
  const transition = actif && !etat.preparation ? `transform ${etat.restant}s cubic-bezier(0.45,0,0.55,1)` : 'transform 0.5s ease-out';
  const grainsRemplis = etat.preparation ? 0 : Math.floor((etat.progression ?? 0) * GRAINS + 0.0001);
  const annonce = etat.preparation ? 'Installe-toi. On commence dans un instant.' : `${phase.label}, ${phase.dur} secondes.`;

  return (
    <div className="grid justify-items-center gap-8 text-center">
      <div className="grid gap-2">
        <h2 className="text-[clamp(1.5rem,3.4vw,2.1rem)] font-bold text-white">{exercice.titre}</h2>
        {sousTitre && <p className="text-white/65">{sousTitre}</p>}
      </div>

      <div className="relative aspect-square w-[min(84vw,440px)]">
        {/* Couronne de grains : le temps de la phase en cours */}
        <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden="true">
          {Array.from({ length: GRAINS }, (_, i) => (
            <rect
              key={i}
              x="196"
              y="6"
              width="8"
              height="14"
              rx="2"
              transform={`rotate(${(i * 360) / GRAINS} 200 200)`}
              fill={i < grainsRemplis ? 'var(--gold)' : 'rgba(255,255,255,0.14)'}
            />
          ))}
        </svg>

        <div className="absolute inset-[9%] will-change-transform" style={{ transform: `scale(${echelle})`, transition }}>
          <svg viewBox="0 0 400 400" className="size-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id="resp-halo" r="50%">
                <stop offset="55%" stopColor="var(--gold)" stopOpacity="0.32" />
                <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="resp-reflet" cx="38%" cy="32%" r="62%">
                <stop offset="0%" stopColor="white" stopOpacity="0.55" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <clipPath id="resp-coeur">
                <circle cx="200" cy="200" r="132" />
              </clipPath>
            </defs>
            <circle cx="200" cy="200" r="200" fill="url(#resp-halo)" />
            <circle cx="200" cy="200" r="160" fill="none" stroke="var(--gold)" strokeOpacity="0.3" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="132" fill="var(--gold)" />
            <g clipPath="url(#resp-coeur)" opacity="0.14">
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x="60" y={76 + i * 22} width="280" height="8" fill="var(--indigo-deep)" />
              ))}
            </g>
            <circle cx="200" cy="200" r="132" fill="url(#resp-reflet)" />
          </svg>
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
          <span className="font-display text-[clamp(1.4rem,4.5vw,1.9rem)] font-bold text-indigo-deep">{phase ? phase.label : 'Installe-toi'}</span>
          <span className="font-display text-[clamp(3.4rem,11vw,5rem)] leading-none font-bold text-indigo-deep tabular-nums">{Math.max(1, Math.ceil(etat.restant))}</span>
          {!actif && <span className="mt-1 font-semibold text-indigo-deep/75">En pause</span>}
        </div>
        <p className="sr-only" aria-live="polite">
          {actif ? annonce : 'En pause.'}
        </p>
      </div>

      <ol className="flex flex-wrap justify-center gap-2" aria-label="Les phases d’un cycle">
        {phases.map((p, i) => (
          <li
            key={i}
            className={`rounded-full px-4 py-2 text-[0.95rem] font-semibold transition-colors duration-300 ${!etat.preparation && i === etat.phase ? 'bg-white text-indigo-deep' : 'bg-white/8 text-white/70'}`}
          >
            {p.label} · {p.dur} s
          </li>
        ))}
      </ol>

      <div className="grid w-[min(60vw,200px)] justify-items-center gap-2">
        <BandeTissee total={cycles} courant={etat.preparation ? 0 : etat.cycle} sombre taille={22} className="w-full" libelle="Cycles de respiration" />
        <p className="text-[0.95rem] text-white/65">{etat.preparation ? `${cycles} cycles` : `Cycle ${etat.cycle + 1} sur ${cycles}`}</p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-gold min-w-[150px]" onClick={() => setActif((a) => !a)}>
          {actif ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {actif ? 'Pause' : 'Reprendre'}
        </button>
        <button type="button" className="btn btn-sombre" onClick={recommencer}>
          <RotateCcw size={18} aria-hidden="true" />
          Recommencer
        </button>
        <SonAmbiance enCours={actif} />
      </div>
    </div>
  );
}
