import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import SceneRespiration, { sceneDe } from '../components/illustrations/ScenesRespiration.jsx';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { useChrono } from '../components/parcours/minuteur.js';
import { MEDIAS } from '../content/medias.js';

const PETIT = 0.58;
const GRAND = 1;
const PREPARATION = 3;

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
 * Respiration guidée dans une scène vivante (lagune, plage, collines, baobab…, voir ScenesRespiration) :
 * son geste suit exactement la durée de chaque phase (config.phases), une fine barre montre le temps
 * de la phase en cours, et chaque cycle terminé tisse un carré.
 * Le compte à rebours reste lisible en texte quand les animations sont réduites.
 */
export default function Respiration({ exercice, selecteur, onTerminer }) {
  const { phases = [], cycles = 4, libelle } = exercice.config ?? {};
  // La scène s'affiche tout de suite ; la séance ne part qu'après « Commencer ».
  const [demarre, setDemarre] = useState(false);
  const [actif, setActif] = useState(false);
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
      texte: `Tu as respiré ${cycles} cycles. Remarque comment tu te sens maintenant.`,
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
  const scene = sceneDe(exercice);
  const niveau = (echelle - PETIT) / (GRAND - PETIT);
  const duree = actif && !etat.preparation ? etat.restant : 0.6;
  const annonce = etat.preparation ? 'Installe-toi. On commence dans un instant.' : `${phase.label}, ${phase.dur} secondes.`;

  return (
    <div className="grid justify-items-center gap-8 text-center">
      <div className="grid gap-2">
        <h2 className="text-[clamp(1.5rem,3.4vw,2.1rem)] font-semibold text-white">{exercice.titre}</h2>
        {!demarre && selecteur ? <div className="mt-2">{selecteur}</div> : libelle && <p className="text-white/65">{libelle}</p>}
      </div>

      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] sm:aspect-[16/9] lg:aspect-[2.3/1]">
        <SceneRespiration scene={scene} niveau={niveau} duree={duree} className="absolute inset-0" />

        {!demarre && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/15">
            <button
              type="button"
              className="btn btn-gold min-w-[200px] text-[1.1rem] shadow-[0_14px_40px_-12px_rgb(0_0_0/0.6)]"
              onClick={() => {
                setDemarre(true);
                setActif(true);
              }}
              autoFocus
            >
              <Play size={20} aria-hidden="true" />
              Commencer
            </button>
          </div>
        )}

        {/* Consigne et compte à rebours, posés dans le ciel */}
        {demarre && (
        <div className="absolute top-[7%] left-[6%] flex flex-col items-start text-left text-white [text-shadow:0_2px_18px_rgb(0_0_0/0.45)]" aria-hidden="true">
          <span className="font-display text-[clamp(1.3rem,3.6vw,1.9rem)] font-semibold">{phase ? phase.label : 'Installe-toi'}</span>
          <span className="font-display text-[clamp(3rem,9vw,4.6rem)] leading-none font-semibold tabular-nums">{Math.max(1, Math.ceil(etat.restant))}</span>
          {!actif && <span className="mt-1 rounded-full bg-black/25 px-3 py-0.5 text-[0.9rem] font-semibold">En pause</span>}
        </div>
        )}

        {/* Temps de la phase en cours */}
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/20" aria-hidden="true">
          <div className="h-full bg-gold" style={{ width: `${etat.preparation ? 0 : (etat.progression ?? 0) * 100}%`, transition: actif ? 'width 0.1s linear' : 'none' }} />
        </div>
        <p className="sr-only" aria-live="polite">
          {!demarre ? '' : actif ? annonce : 'En pause.'}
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

      {demarre && (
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
      )}
    </div>
  );
}
