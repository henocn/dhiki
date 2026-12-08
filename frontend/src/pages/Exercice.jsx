import { ArrowRight, ChevronDown, Clock, Play, TriangleAlert, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import FinExercice from '../components/parcours/FinExercice.jsx';
import { EtatErreur } from '../components/ui.jsx';
import Ancrage from '../exercices/Ancrage.jsx';
import { AVERTISSEMENTS, INTROS } from '../exercices/data.js';
import Ecriture from '../exercices/Ecriture.jsx';
import Journal from '../exercices/Journal.jsx';
import Pomodoro from '../exercices/Pomodoro.jsx';
import { EcouteActive, PoserLimites } from '../exercices/Quiz.jsx';
import Respiration from '../exercices/Respiration.jsx';
import Scan from '../exercices/Scan.jsx';
import Valeurs from '../exercices/Valeurs.jsx';
import { useApi } from '../lib/api.js';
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

// Note d'avertissement repliable avant un contenu difficile.
function Avertissement({ texte, sombre }) {
  return (
    <details className={`group max-w-[620px] rounded-2xl p-4 ${sombre ? 'bg-white/6 ring-1 ring-white/12' : 'bg-gold-tint'}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2.5 font-semibold [&::-webkit-details-marker]:hidden">
        <TriangleAlert size={18} aria-hidden="true" />
        Avant de commencer, une petite note
        <ChevronDown size={18} className="ml-auto transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <p className={`mt-3 ${sombre ? 'text-white/80' : 'text-ink'}`}>{texte}</p>
    </details>
  );
}

// Écran d'avant-propos : durée, déroulé, et un seul bouton pour commencer.
function Intro({ exercice, sombre, onCommencer }) {
  const intro = INTROS[exercice.type];
  const besoin = besoinDe(exercice.type);
  const phases = exercice.type === 'respiration' ? exercice.config?.phases : null;
  const avertissement = AVERTISSEMENTS[exercice.type];
  const doux = sombre ? 'text-white/70' : 'text-ink-soft';

  return (
    <div className="grid max-w-[760px] animate-lever gap-7 py-6 sm:py-12">
      <p className={`flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold ${doux}`}>
        <span>{besoin.libelle}</span>
        <span className="flex items-center gap-1.5">
          <Clock size={16} aria-hidden="true" />
          {exercice.meta || DUREES_TYPE[exercice.type]}
        </span>
      </p>
      <h1 className={`text-[clamp(2.6rem,7vw,4.8rem)] leading-[1.04] font-bold ${sombre ? 'text-white' : ''}`}>{exercice.titre}</h1>
      {exercice.description && <p className={`max-w-[52ch] text-[1.2rem] leading-relaxed ${sombre ? 'text-white/85' : 'text-ink'}`}>{exercice.description}</p>}
      {intro?.deroule && <p className={`max-w-[56ch] ${doux}`}>{intro.deroule}</p>}
      {phases?.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Rythme de la respiration">
          {phases.map((p, i) => (
            <li key={i} className={`rounded-full px-4 py-2 font-semibold ${sombre ? 'bg-white/8 text-white/85' : 'bg-surface-2'}`}>
              {p.label} · {p.dur} s
            </li>
          ))}
          <li className={`rounded-full px-4 py-2 font-semibold ${doux}`}>× {exercice.config.cycles} cycles</li>
        </ul>
      )}
      {avertissement && <Avertissement texte={avertissement} sombre={sombre} />}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button type="button" onClick={onCommencer} className={`btn min-w-[190px] text-[1.05rem] ${sombre ? 'btn-gold' : 'btn-indigo'}`} autoFocus>
          <Play size={18} aria-hidden="true" />
          Commencer
        </button>
        <p className={`text-[0.95rem] ${doux}`}>Tu peux t’arrêter à tout moment.</p>
      </div>
    </div>
  );
}

/*
 * Lecteur d'un outil : avant-propos → exercice en plein écran calme → fin (fond papier, lumière revenue).
 * Les outils minutés (respiration, scan, minuteur) se font dans un écran tamisé.
 */
function Lecteur({ exercice }) {
  const [phase, setPhase] = useState('intro');
  const [resume, setResume] = useState(null);
  const [session, setSession] = useState(0);
  const Composant = COMPOSANTS[exercice.type];
  const sombre = Boolean(INTROS[exercice.type]?.sombre) && phase !== 'fin';
  const fallback = exercice.rubrique ? `/rubriques/${exercice.rubrique.slug}` : '/outils';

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
    <div className={`min-h-[calc(100dvh-var(--hauteur-entete))] pb-28 transition-colors duration-500 lg:pb-16 ${sombre ? 'bg-indigo-deep text-white' : 'bg-paper'}`}>
      <div className="conteneur max-w-[1000px] pt-4 sm:pt-6">
        <div className="mb-4 flex items-center justify-between gap-4 sm:mb-8">
          <Quitter sombre={sombre} fallback={fallback} />
        </div>
        {phase === 'intro' && <Intro exercice={exercice} sombre={sombre} onCommencer={() => setPhase('en-cours')} />}
        {phase === 'en-cours' && (
          <div className="animate-fondu pb-6">
            <h1 className="sr-only">{exercice.titre}</h1>
            <Composant key={session} exercice={exercice} sombre={sombre} onTerminer={terminer} />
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
  const { data: exercice, error, loading, reload } = useApi(`/exercices/${encodeURIComponent(slug)}`);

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
