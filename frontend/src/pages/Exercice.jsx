import { ArrowRight, Clock, Maximize2, Minimize2, TriangleAlert, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import FinExercice from '../components/parcours/FinExercice.jsx';
import { EtatErreur, Modale } from '../components/ui.jsx';
import Ancrage from '../exercices/Ancrage.jsx';
import { ChoixOutil } from '../exercices/commun.jsx';
import { AVERTISSEMENTS, INTROS } from '../exercices/data.js';
import Ecriture from '../exercices/Ecriture.jsx';
import Journal from '../exercices/Journal.jsx';
import Pomodoro from '../exercices/Pomodoro.jsx';
import { EcouteActive, PoserLimites } from '../exercices/Quiz.jsx';
import Respiration from '../exercices/Respiration.jsx';
import Scan from '../exercices/Scan.jsx';
import Valeurs from '../exercices/Valeurs.jsx';
import { useApi } from '../lib/api.js';
import { FUSIONS, lienOutil } from '../lib/outils.js';
import { besoinDe, DUREES_TYPE } from '../lib/themes.js';

const COMPOSANTS = {
  respiration: Respiration,
  journal: Journal,
  ancrage: Ancrage,
  scan: Scan,
  valeurs: Valeurs,
  ecriture: Ecriture,
  ecoute: EcouteActive,
  limites: PoserLimites,
  pomodoro: Pomodoro,
};

// Lien discret pour quitter l'outil (revient en arrière dans le site si possible).
function Quitter({ sombre, fallback }) {
  const navigate = useNavigate();
  // Revient à la page précédente, sinon à la page de repli.
  function quitter(event) {
    event.preventDefault();
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallback);
  }
  return (
    <a
      href={fallback}
      onClick={quitter}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full pr-4 pl-2 font-semibold transition-colors ${sombre ? 'text-white/70 hover:bg-white/8 hover:text-white' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`}
    >
      <X size={20} aria-hidden="true" />
      Quitter l’outil
    </a>
  );
}

// Bouton « Focus » : passe l'outil en plein écran (et en sort). Caché si le navigateur ne le permet pas.
function Focus({ cible, sombre }) {
  const [actif, setActif] = useState(false);
  useEffect(() => {
    const suivre = () => setActif(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', suivre);
    return () => {
      document.removeEventListener('fullscreenchange', suivre);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return null;
  // Entre en plein écran ou en sort.
  function basculer() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else cible.current?.requestFullscreen().catch(() => {});
  }
  const Icone = actif ? Minimize2 : Maximize2;
  return (
    <button
      type="button"
      onClick={basculer}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold transition-colors ${sombre ? 'bg-white/10 text-white hover:bg-white/18' : 'bg-surface-2 text-ink hover:bg-line'}`}
      aria-pressed={actif}
    >
      <Icone size={17} aria-hidden="true" />
      {actif ? 'Sortir' : 'Focus'}
    </button>
  );
}

// Bouton « ? » : explique l'outil dans une fenêtre, seulement si on la demande.
function Explications({ exercice, sombre }) {
  const [ouvert, setOuvert] = useState(false);
  const intro = INTROS[exercice.type];
  const besoin = besoinDe(exercice.type);
  const phases = exercice.type === 'respiration' ? exercice.config?.phases : null;
  const avertissement = AVERTISSEMENTS[exercice.type];
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={`flex size-11 items-center justify-center rounded-full font-display text-[1.25rem] transition-colors ${sombre ? 'bg-white/10 text-white hover:bg-white/18' : 'bg-surface-2 text-ink hover:bg-line'}`}
        aria-label="Comment ça marche ?"
        title="Comment ça marche ?"
      >
        ?
      </button>
      <Modale ouvert={ouvert} onFermer={() => setOuvert(false)} titre={exercice.titre} ton={sombre ? 'sombre' : 'clair'}>
        <div className={`grid gap-5 ${sombre ? 'text-white/85' : 'text-ink'}`}>
          <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem] font-semibold ${sombre ? 'text-white/65' : 'text-ink-soft'}`}>
            <span>{besoin.libelle}</span>
            <span className="flex items-center gap-1.5">
              <Clock size={15} aria-hidden="true" />
              {exercice.meta || DUREES_TYPE[exercice.type]}
            </span>
          </p>
          {exercice.description && <p className="text-[1.05rem] leading-relaxed">{exercice.description}</p>}
          {intro?.deroule && <p className="leading-relaxed">{intro.deroule}</p>}
          {phases?.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Rythme de la respiration">
              {phases.map((p, i) => (
                <li key={i} className={`rounded-full px-3.5 py-1.5 text-[0.92rem] font-semibold ${sombre ? 'bg-white/10' : 'bg-surface-2'}`}>
                  {p.label} · {p.dur} s
                </li>
              ))}
              <li className="px-1 py-1.5 text-[0.92rem] font-semibold opacity-75">× {exercice.config.cycles} cycles</li>
            </ul>
          )}
          {avertissement && (
            <p className={`flex gap-2.5 rounded-xl p-4 text-[0.95rem] ${sombre ? 'bg-white/8' : 'bg-gold-tint'}`}>
              <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              {avertissement}
            </p>
          )}
          <p className={`text-[0.92rem] ${sombre ? 'text-white/60' : 'text-ink-soft'}`}>Tu peux t’arrêter à tout moment.</p>
        </div>
      </Modale>
    </>
  );
}

/*
 * Lecteur d'un outil : on arrive directement sur l'exercice (le bouton « ? » l'explique au besoin) → fin.
 * Les outils minutés (respiration, scan, minuteur) se font dans un écran tamisé.
 * Un outil regroupé (config.choix) reçoit le choix de l'adresse (?choix=…) fondu dans sa config, et un sélecteur.
 */
function Lecteur({ exercice: base }) {
  const [params, setParams] = useSearchParams();
  const options = base.config?.choix ?? [];
  const choix = options.find((c) => c.id === params.get('choix')) ?? options[0] ?? null;
  const exercice = useMemo(() => (choix ? { ...base, config: { ...base.config, ...choix } } : base), [base, choix]);
  const [phase, setPhase] = useState('en-cours');
  const [resume, setResume] = useState(null);
  const [session, setSession] = useState(0);
  const cadre = useRef(null);
  const Composant = COMPOSANTS[exercice.type];
  const sombre = Boolean(INTROS[exercice.type]?.sombre) && phase !== 'fin';
  const fallback = exercice.rubrique ? `/rubriques/${exercice.rubrique.slug}` : '/outils';
  const selecteur =
    options.length > 1 ? (
      <ChoixOutil options={options} valeur={choix.id} onChoisir={(id) => setParams({ choix: id }, { replace: true })} libelle="Choisir" sombre={sombre} />
    ) : null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase, session]);

  // Reçoit le résumé de l'outil et affiche l'écran de fin (un seul passage).
  const terminer = useCallback((r) => {
    setResume((deja) => deja ?? r);
    setPhase('fin');
  }, []);

  // Relance l'outil depuis le début.
  const recommencer = useCallback(() => {
    setResume(null);
    setSession((s) => s + 1);
    setPhase('en-cours');
  }, []);

  if (!Composant) {
    return (
      <div className="conteneur max-w-[760px] py-16">
        <EtatErreur error={{ status: 404 }} />
      </div>
    );
  }

  return (
    <div ref={cadre} className={`min-h-[calc(100dvh-var(--hauteur-entete))] overflow-y-auto pb-12 transition-colors duration-500 lg:pb-16 ${sombre ? 'bg-indigo-deep text-white' : 'bg-paper'}`}>
      {/* Outils à lire et à écrire : une colonne étroite, tout reste sous les yeux. Scènes et écran de fin : pleine largeur. */}
      <div className={`conteneur pt-3 sm:pt-6 ${sombre || phase === 'fin' ? 'max-w-[1280px]' : 'max-w-[820px]'}`}>
        <div className="mb-3 flex items-center justify-between gap-4 sm:mb-7">
          <Quitter sombre={sombre} fallback={fallback} />
          {phase !== 'fin' && (
            <div className="flex items-center gap-2">
              <Focus cible={cadre} sombre={sombre} />
              <Explications exercice={exercice} sombre={sombre} />
            </div>
          )}
        </div>
        {phase === 'en-cours' && (
          <div className="animate-fondu pb-6">
            <h1 className="sr-only">{exercice.titre}</h1>
            <Composant key={`${session}-${choix?.id}`} exercice={exercice} sombre={sombre} selecteur={selecteur} onTerminer={terminer} />
          </div>
        )}
        {phase === 'fin' && resume && <FinExercice exercice={exercice} resume={resume} onRecommencer={recommencer} />}
      </div>
    </div>
  );
}

// Page d'un outil : charge sa définition depuis l'API puis lance le lecteur.
export default function Exercice() {
  const { slug } = useParams();
  const fusion = FUSIONS[slug];
  const { data: exercice, error, loading, reload } = useApi(fusion ? null : `/exercices/${encodeURIComponent(slug)}`);

  // Ancienne adresse d'un outil regroupé : on ouvre la page commune sur le bon choix.
  if (fusion) return <Navigate to={lienOutil(slug)} replace />;

  if (loading || (!exercice && !error)) {
    return (
      <div className="conteneur max-w-[1000px] py-14" role="status" aria-label="Chargement de l’outil">
        <div className="squelette mb-6 h-5 w-40" />
        <div className="squelette mb-4 h-16 w-[min(90%,560px)]" />
        <div className="squelette mb-3 h-5 w-[min(80%,480px)]" />
        <div className="squelette h-5 w-[min(60%,360px)]" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="conteneur grid max-w-[760px] gap-6 py-16">
        <EtatErreur error={error} onRetry={reload} />
        <Link to="/outils" className="lien inline-flex w-fit items-center gap-1.5">
          Voir tous les outils
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }
  return <Lecteur key={exercice.slug} exercice={exercice} />;
}
