import { ArrowRight, Check, FileDown, FolderHeart, LifeBuoy, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { limiteAtteinte, MAX_ECRITS, sauvegarderEcrit } from '../../lib/ecrits.js';
import { useApi } from '../../lib/api.js';
import { exigerCompte, useCompte } from '../../lib/compte.js';
import { meteoLocale, noterMeteo } from '../../lib/local.js';
import { ACCUEILS, humeurDe } from '../../lib/meteo.js';
import { exporterEnPdf } from '../../lib/pdf.js';
import { besoinDe } from '../../lib/themes.js';
import MonTissu from '../illustrations/MonTissu.jsx';
import { useToasts } from '../Toasts.jsx';
import { BoutonFavori, CarteOutil, CarteTheme } from '../ui.jsx';
import { useUrgence } from '../urgence/UrgenceContext.jsx';
import CarreTisse from './CarreTisse.jsx';
import ChoixMeteo from './ChoixMeteo.jsx';

// Bloc « garder ce que j'ai écrit » : Mes écrits (dans le compte) et export PDF.
export function BlocEcrit({ ecrit }) {
  const [garde, setGarde] = useState(Boolean(ecrit.dejaGarde));
  const { notifier } = useToasts();
  const navigate = useNavigate();
  const pleine = !garde && limiteAtteinte();
  const extrait = ecrit.contenu.replace(/\s+/g, ' ').trim().slice(0, 220);

  // Enregistre l'écrit dans Mes écrits ; sans compte, propose d'en créer un d'abord.
  function garder() {
    if (garde) return;
    exigerCompte('Pour garder ce que tu as écrit et le relire quand tu veux.', enregistrer);
  }

  // Enregistre vraiment l'écrit.
  function enregistrer() {
    if (sauvegarderEcrit(ecrit.label, ecrit.contenu)) {
      setGarde(true);
      notifier('Gardé dans Mes écrits', {
        action: {
          libelle: 'Voir',
          faire: () => navigate('/mon-espace#ecrits'),
        },
      });
    } else {
      notifier('Impossible d’enregistrer. Essaie l’export PDF.', { erreur: true });
    }
  }

  // Ouvre la version imprimable (PDF).
  function exporter() {
    if (!exporterEnPdf(ecrit.label, ecrit.contenu)) notifier('La fenêtre d’impression a été bloquée. Autorise les fenêtres pour ce site, puis réessaie.', { erreur: true });
  }

  return (
    <div className="grid gap-5 rounded-(--radius-card) bg-surface p-5 ring-1 ring-line sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
      <figure className="relative overflow-hidden rounded-xl bg-paper px-5 py-4 ring-1 ring-line" aria-hidden="true">
        <p
          className="line-clamp-4 font-quote text-[1.15rem] leading-[1.75] text-ink-soft"
          style={{
            backgroundImage: 'repeating-linear-gradient(transparent 0 calc(1.75em - 1px), var(--line) calc(1.75em - 1px) 1.75em)',
          }}
        >
          {extrait}
        </p>
        <figcaption className="mt-2 text-[0.8rem] font-semibold tracking-wide text-ink-faint uppercase">{ecrit.label}</figcaption>
      </figure>
      <div className="grid gap-4">
        <div>
          <p className="text-[1.15rem] font-semibold">{garde ? 'C’est gardé dans Mes écrits.' : 'Veux-tu garder ce que tu as écrit ?'}</p>
          <p className="text-[0.95rem] text-ink-soft">{pleine ? `Tu as déjà ${MAX_ECRITS} écrits : le plus ancien laissera sa place.` : 'Gardé dans ton compte, pour le relire quand tu veux.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {garde ? (
            <Link to="/mon-espace#ecrits" className="btn btn-contour btn-sm">
              <Check size={16} className="text-palm" aria-hidden="true" />
              Voir Mes écrits
            </Link>
          ) : (
            <button type="button" className="btn btn-indigo btn-sm" onClick={garder}>
              <FolderHeart size={16} aria-hidden="true" />
              Garder dans Mes écrits
            </button>
          )}
          <button type="button" className="btn btn-contour btn-sm" onClick={exporter}>
            <FileDown size={16} aria-hidden="true" />
            Exporter en PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// « Comment te sens-tu maintenant ? » : une météo en un geste, ajoutée au tissu.
export function BlocMeteo({ titre = 'Comment te sens-tu maintenant ?' }) {
  const [choix, setChoix] = useState(null);
  const { compte } = useCompte();
  const entrees = meteoLocale.utiliser();
  const { ouvrirUrgence } = useUrgence();
  const humeur = humeurDe(choix);

  // Affiche la réponse ; avec un compte, ajoute aussi le carré du jour au tissu.
  function choisir(id) {
    setChoix(id);
    if (compte) noterMeteo({ humeur: id });
  }

  return (
    <section className="grid gap-5 rounded-(--radius-panel) bg-surface-2 p-6 sm:p-9" aria-labelledby="fin-meteo">
      <div className="grid gap-1.5">
        <h2 id="fin-meteo" className="text-[clamp(1.5rem,3vw,2rem)] font-bold">
          {titre}
        </h2>
        <p className="text-ink-soft">Facultatif. Avec un compte, ta réponse tisse le carré du jour dans ton tissu.</p>
      </div>
      <ChoixMeteo valeur={choix} onChoisir={choisir} libelle={titre} />
      {humeur && (
        <div key={humeur.id} className="flex animate-fondu flex-col gap-5 rounded-(--radius-card) bg-surface p-5 ring-1 ring-line sm:flex-row sm:items-center sm:p-6" aria-live="polite">
          <CarreTisse humeur={humeur.id} taille={96} />
          <div className="grid grow gap-3">
            <p className="font-display text-[1.25rem] leading-snug font-bold">{ACCUEILS[humeur.id]}</p>
            {compte ? (
              <>
                <MonTissu entrees={entrees} jours={14} colonnes={14} taille={22} className="w-full max-w-[420px]" />
                <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.95rem] text-ink-soft">
                  Ajouté à ton tissu.
                  <Link to="/mon-espace#tissu" className="lien">
                    Voir mon tissu
                  </Link>
                </p>
              </>
            ) : (
              <p className="text-[0.95rem] text-ink-soft">
                <button type="button" className="lien" onClick={() => exigerCompte('Pour garder ta météo et tisser ton tissu jour après jour.', () => noterMeteo({ humeur: humeur.id }))}>
                  Crée ton compte
                </button>{' '}
                pour l’ajouter à ton tissu.
              </p>
            )}
            {humeur.fragile && (
              <div className="rounded-2xl bg-clay-tint p-4">
                <p className="font-semibold">Si tu as des pensées qui te font peur, parle à quelqu’un maintenant.</p>
                <button type="button" onClick={ouvrirUrgence} className="btn btn-clay btn-sm mt-3">
                  <LifeBuoy size={16} aria-hidden="true" />
                  J’ai besoin d’aide
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// Choisit deux autres outils à proposer : même thème d'abord, puis même besoin.
function autresOutils(tous, exercice) {
  const autres = (tous ?? []).filter((e) => e.slug !== exercice.slug && e.slug !== 'respiration-urgence');
  const memeTheme = autres.filter((e) => exercice.rubrique && e.rubrique?.slug === exercice.rubrique.slug);
  const besoin = besoinDe(exercice.type).id;
  const memeBesoin = autres.filter((e) => besoinDe(e.type).id === besoin && !memeTheme.includes(e));
  const reste = autres.filter((e) => !memeTheme.includes(e) && !memeBesoin.includes(e));
  return [...memeTheme, ...memeBesoin, ...reste].slice(0, 2);
}

/*
 * Écran de fin d'un outil : ce qui a été fait, ce qu'on peut garder, la météo d'après,
 * et toujours une suite (thème, autre outil, recommencer, garder pour plus tard).
 */
export default function FinExercice({ exercice, resume, onRecommencer }) {
  const titre = useRef(null);
  const { data: tous } = useApi('/exercices');
  const suggestions = autresOutils(tous, exercice);

  useEffect(() => {
    titre.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="grid gap-10 sm:gap-12">
      <header className="grid animate-lever gap-4">
        <p className="flex items-center gap-2 font-semibold text-palm">
          <Check size={18} aria-hidden="true" />
          {exercice.titre} · terminé
        </p>
        <h1 ref={titre} tabIndex={-1} className="max-w-[20ch] text-[clamp(2.3rem,5.6vw,3.9rem)] leading-[1.02] font-bold outline-none">
          {resume.titre}
        </h1>
        {resume.texte && <p className="max-w-[58ch] text-[1.15rem] text-ink-soft">{resume.texte}</p>}
      </header>

      {resume.details && <div className="max-w-[720px]">{resume.details}</div>}
      {resume.ecrit && <BlocEcrit ecrit={resume.ecrit} />}

      <BlocMeteo />

      <section className="grid gap-5" aria-labelledby="fin-suite">
        <h2 id="fin-suite" className="text-[clamp(1.5rem,3vw,2rem)] font-bold">
          Et maintenant&nbsp;?
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {exercice.rubrique && <CarteTheme rubrique={exercice.rubrique} className="min-h-[230px]" />}
          {suggestions.map((e) => (
            <CarteOutil key={e.slug} exercice={e} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="button" className="btn btn-indigo" onClick={onRecommencer}>
            <RotateCcw size={18} aria-hidden="true" />
            Recommencer
          </button>
          <BoutonFavori type="exercice" slug={exercice.slug} titre={exercice.titre} className="min-h-12" />
          <Link to="/outils" className="btn btn-discret">
            Tous les outils
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
