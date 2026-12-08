import { ArrowRight, ChevronDown, Download, FileDown, KeyRound, Lock, Moon, Smartphone, Sun, Trash2, Type, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import MeteoIcone from '../components/illustrations/Meteo.jsx';
import { Motif } from '../components/illustrations/Tissage.jsx';
import MonTissu from '../components/illustrations/MonTissu.jsx';
import ChoixMeteo from '../components/parcours/ChoixMeteo.jsx';
import { codesLocaux, oublierCode, restaurerCode } from '../components/parcours/codesQuestions.js';
import { useToasts } from '../components/Toasts.jsx';
import { EtatVide, Modale } from '../components/ui.jsx';
import { supprimerEcrit, useEcrits } from '../lib/ecrits.js';
import { basculerFavori, favorisLocaux, jourLocal, meteoLocale, noterMeteo, preferencesLocales, toutEffacer } from '../lib/local.js';
import { ACCUEILS, HUMEURS, humeurDe } from '../lib/meteo.js';
import { exporterEnPdf } from '../lib/pdf.js';
import { themeDe } from '../lib/themes.js';
import { formaterDate } from '../lib/utils.js';

const ANCRES = [
  { id: 'tissu', libelle: 'Mon tissu' },
  { id: 'ecrits', libelle: 'Mes écrits' },
  { id: 'favoris', libelle: 'Gardé pour plus tard' },
  { id: 'donnees', libelle: 'Mes données' },
];

// Page « Mon espace » : tout ce qui est personnel, gardé uniquement sur l'appareil.
export default function MonEspace() {
  const ecrits = useEcrits();
  const favoris = favorisLocaux.utiliser();
  const meteo = meteoLocale.utiliser();
  const compte = {
    tissu: meteo.length,
    ecrits: ecrits.length,
    favoris: favoris.length,
  };

  return (
    <div className="pb-28 lg:pb-8">
      <header className="conteneur grid gap-6 pt-10 pb-12 sm:pt-16 sm:pb-16">
        <h1 className="text-[clamp(2.75rem,7vw,5rem)] leading-[1.04] font-bold">Mon espace</h1>
        <p className="flex max-w-[34ch] items-start gap-3 font-display text-[clamp(1.35rem,2.6vw,1.8rem)] leading-snug font-bold text-ink">
          <Lock className="mt-1.5 shrink-0 text-palm" size={26} aria-hidden="true" />
          Rien de ce qui est ici n’est sur un serveur. Tout reste sur ce téléphone.
        </p>
        <p className="max-w-[58ch] text-ink-soft">Pas de compte, pas de mot de passe : ton tissu, tes écrits et ce que tu as gardé vivent dans ce navigateur. Si tu effaces ses données, ils disparaissent aussi.</p>
        <nav aria-label="Sections de Mon espace" className="border-t border-line pt-5">
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {ANCRES.map((a) => (
              <li key={a.id}>
                <a href={`#${a.id}`} className="inline-flex min-h-11 items-baseline gap-1.5 font-semibold underline decoration-line decoration-2 underline-offset-[6px] hover:text-indigo hover:decoration-current">
                  {a.libelle}
                  {compte[a.id] > 0 && <span className="text-[0.88rem] font-bold inline-block text-ink-faint tabular-nums">{compte[a.id]}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <Tissu entrees={meteo} />
      <Ecrits ecrits={ecrits} />
      <Favoris favoris={favoris} />
      <MesQuestions />
      <Donnees
        nb={{
          meteo: meteo.length,
          ecrits: ecrits.length,
          favoris: favoris.length,
        }}
      />
    </div>
  );
}

/* ───────────── Mon tissu ───────────── */

// Statistiques douces du mois : jours notés et météo la plus fréquente (jamais de série à tenir).
function statsDuMois(entrees) {
  const mois = jourLocal().slice(0, 7);
  const duMois = entrees.filter((e) => e.jour?.startsWith(mois));
  const parHumeur = new Map();
  duMois.forEach((e) => parHumeur.set(e.humeur, (parHumeur.get(e.humeur) ?? 0) + 1));
  const classement = [...parHumeur.entries()].filter(([id]) => humeurDe(id)).sort((a, b) => b[1] - a[1]);
  return { jours: duMois.length, classement };
}

// Section « Mon tissu » : 8 semaines tissées, légende, et la météo du jour.
function Tissu({ entrees }) {
  const [changer, setChanger] = useState(false);
  const aujourdhui = entrees.find((e) => e.jour === jourLocal());
  const humeurDuJour = humeurDe(aujourdhui?.humeur);
  const { jours, classement } = statsDuMois(entrees);
  const vide = entrees.length === 0;

  // Note (ou change) la météo du jour.
  function choisir(id) {
    noterMeteo({ humeur: id });
    setChanger(false);
  }

  return (
    <section id="tissu" className="conteneur scroll-mt-24 pb-20 sm:pb-28" aria-labelledby="tissu-titre">
      <div className={`grid gap-6 rounded-(--radius-panel) bg-surface p-6 shadow-soft ring-1 ring-line sm:p-10 lg:gap-12 ${vide ? '' : 'lg:grid-cols-[1.35fr_1fr]'}`}>
        <div className="grid content-start gap-6">
          <div className="grid gap-2">
            <h2 id="tissu-titre" className="titre-section">
              Mon tissu
            </h2>
            <p className="max-w-[60ch] text-ink-soft">Chaque jour où tu notes ta météo tisse un carré. Les jours sans note restent en pointillés, sans reproche : on reprend quand on veut.</p>
          </div>

          {vide ? (
            <div className="grid gap-5 rounded-(--radius-card) border border-dashed border-line p-5 sm:p-6">
              <p className="font-display text-[1.35rem] font-bold">Ton tissu commence aujourd’hui.</p>
              <p className="text-ink-soft">Quel temps fait-il à l’intérieur&nbsp;? Un geste suffit pour tisser ton premier carré.</p>
              <ChoixMeteo valeur={null} onChoisir={choisir} libelle="Ta météo du jour" />
            </div>
          ) : (
            <>
              <MonTissu entrees={entrees} jours={56} colonnes={14} taille={30} className="hidden w-full sm:block" />
              <MonTissu entrees={entrees} jours={56} colonnes={7} taille={34} className="w-full sm:hidden" />
              <p className="font-display text-[1.25rem] font-bold">
                {jours > 0 ? `Tu as pris soin de toi ${jours} jour${jours > 1 ? 's' : ''} ce mois-ci.` : 'Pas encore de carré ce mois-ci. Ton tissu t’attend, sans pression.'}
              </p>
              <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Légende des couleurs">
                {HUMEURS.map((h) => (
                  <li key={h.id} className="flex items-center gap-1.5 text-[0.88rem] text-ink-soft">
                    <span className="size-3 rounded-[4px]" style={{ background: h.couleur }} aria-hidden="true" />
                    {h.libelle}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {!vide && (
          <div className="grid content-start gap-5">
            <div className="grid gap-4 rounded-(--radius-card) bg-surface-2 p-5 sm:p-6">
              {humeurDuJour && !changer ? (
                <>
                  <p className="text-[0.95rem] font-semibold text-ink-soft">Aujourd’hui</p>
                  <div className="flex items-center gap-4">
                    <MeteoIcone icone={humeurDuJour.icone} couleur={humeurDuJour.couleur} taille={52} />
                    <div className="grid">
                      <strong className="text-[1.2rem]">{humeurDuJour.libelle}</strong>
                      <span className="text-[0.95rem] text-ink-soft">{ACCUEILS[humeurDuJour.id]}</span>
                    </div>
                  </div>
                  <button type="button" className="btn btn-contour btn-sm w-fit" onClick={() => setChanger(true)}>
                    Changer ma météo du jour
                  </button>
                </>
              ) : (
                <>
                  <p className="font-semibold">{changer ? 'Ta météo a changé ?' : 'Et aujourd’hui ?'}</p>
                  <ChoixMeteo valeur={aujourdhui?.humeur ?? null} onChoisir={choisir} libelle="Ta météo du jour" etroit />
                  {changer && (
                    <button type="button" className="btn btn-discret btn-sm w-fit" onClick={() => setChanger(false)}>
                      Garder comme avant
                    </button>
                  )}
                </>
              )}
            </div>
            <Apercu classement={classement} />
          </div>
        )}
      </div>
    </section>
  );
}

// Aperçu du mois : météo la plus fréquente et répartition en barres (SVG simple).
function Apercu({ classement }) {
  if (classement.length === 0) return null;
  const [premiere, nb] = classement[0];
  const h = humeurDe(premiere);
  const max = classement[0][1];
  return (
    <div className="grid gap-4 rounded-(--radius-card) p-1">
      <p className="text-[0.95rem] font-semibold text-ink-soft">Ce mois-ci</p>
      <p className="flex items-center gap-3">
        <MeteoIcone icone={h.icone} couleur={h.couleur} taille={40} />
        <span>
          Ta météo la plus fréquente&nbsp;: <strong>{h.libelle}</strong> ({nb} jour{nb > 1 ? 's' : ''}).
        </span>
      </p>
      <ul className="grid gap-2.5" aria-label="Répartition de ta météo ce mois-ci">
        {classement.map(([id, n]) => {
          const humeur = humeurDe(id);
          return (
            <li key={id} className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3 text-[0.9rem]">
              <span className="truncate">{humeur.libelle}</span>
              <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-3 w-full" aria-hidden="true">
                <rect width="100" height="10" rx="5" fill="var(--surface-2)" />
                <rect width={Math.max(6, (n / max) * 100)} height="10" rx="5" fill={humeur.couleur} />
              </svg>
              <span className="text-right font-semibold tabular-nums">
                {n}
                <span className="sr-only"> jour{n > 1 ? 's' : ''}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ───────────── Mes écrits ───────────── */

// Un écrit dépliable : aperçu, texte complet, export PDF et suppression.
function Ecrit({ ecrit, onSupprimer }) {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  const { notifier } = useToasts();
  return (
    <li className="carte overflow-hidden">
      <button type="button" className="flex w-full cursor-pointer items-start gap-4 p-5 text-left sm:p-6" aria-expanded={ouvert} aria-controls={id} onClick={() => setOuvert((o) => !o)}>
        <span className="grid grow gap-1">
          <span className="flex flex-wrap items-baseline gap-x-3">
            <strong className="text-[1.1rem]">{ecrit.label}</strong>
            <span className="text-[0.9rem] text-ink-soft">{formaterDate(ecrit.date)}</span>
          </span>
          {!ouvert && <span className="line-clamp-2 text-ink-soft">{ecrit.contenu}</span>}
        </span>
        <ChevronDown size={20} className={`mt-1 shrink-0 text-ink-soft transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={id} hidden={!ouvert} className="border-t border-line px-5 pt-4 pb-5 sm:px-6">
        <p className="max-w-[65ch] text-[1.05rem] leading-[1.75] whitespace-pre-line">{ecrit.contenu}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-contour btn-sm"
            onClick={() => {
              if (!exporterEnPdf(ecrit.label, ecrit.contenu, ecrit.date)) notifier('La fenêtre d’impression a été bloquée. Autorise les fenêtres pour ce site.', { erreur: true });
            }}
          >
            <FileDown size={16} aria-hidden="true" />
            Exporter en PDF
          </button>
          <button type="button" className="btn btn-discret btn-sm" onClick={() => onSupprimer(ecrit)}>
            <Trash2 size={16} aria-hidden="true" />
            Supprimer
          </button>
        </div>
      </div>
    </li>
  );
}

// Section « Mes écrits » : suppression différée avec « Annuler » plutôt qu'une fenêtre de confirmation.
function Ecrits({ ecrits }) {
  const [enAttente, setEnAttente] = useState([]);
  const [filtre, setFiltre] = useState(null);
  const minuteurs = useRef(new Map());
  const { notifier } = useToasts();
  const visibles = ecrits.filter((e) => !enAttente.includes(e.id));
  const labels = [...new Set(visibles.map((e) => e.label))];
  const liste = filtre && labels.includes(filtre) ? visibles.filter((e) => e.label === filtre) : visibles;

  // Masque l'écrit tout de suite et ne l'efface vraiment qu'après le délai d'annulation.
  function supprimer(ecrit) {
    setEnAttente((l) => [...l, ecrit.id]);
    const t = setTimeout(() => {
      supprimerEcrit(ecrit.id);
      minuteurs.current.delete(ecrit.id);
      setEnAttente((l) => l.filter((x) => x !== ecrit.id));
    }, 6500);
    minuteurs.current.set(ecrit.id, t);
    notifier('Écrit supprimé', {
      action: {
        libelle: 'Annuler',
        faire: () => {
          clearTimeout(minuteurs.current.get(ecrit.id));
          minuteurs.current.delete(ecrit.id);
          setEnAttente((l) => l.filter((x) => x !== ecrit.id));
        },
      },
    });
  }

  return (
    <section id="ecrits" className="conteneur scroll-mt-24 pb-20 sm:pb-28" aria-labelledby="ecrits-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="ecrits-titre" className="titre-section">
          Mes écrits
        </h2>
        <p className="intro-section">Tes journaux, lettres et notes. Ils ne quittent jamais ce téléphone, sauf si tu les exportes toi-même.</p>
      </div>

      {visibles.length === 0 ? (
        <EtatVide titre="Tu n’as encore rien écrit ici." texte="Écrire quelques lignes aide souvent à démêler ce qu’on ressent. Personne d’autre ne les lira.">
          <Link to="/exercices/journal-emotions" className="btn btn-indigo">
            Écrire dans un journal
          </Link>
        </EtatVide>
      ) : (
        <>
          {labels.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filtrer les écrits">
              <button type="button" className="puce" aria-pressed={!filtre || !labels.includes(filtre)} onClick={() => setFiltre(null)}>
                Tout
              </button>
              {labels.map((l) => (
                <button key={l} type="button" className="puce" aria-pressed={filtre === l} onClick={() => setFiltre(l)}>
                  {l}
                </button>
              ))}
            </div>
          )}
          <ul className="grid max-w-[860px] gap-3">
            {liste.map((e) => (
              <Ecrit key={e.id} ecrit={e} onSupprimer={supprimer} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/* ───────────── Gardé pour plus tard ───────────── */

// Section des favoris (articles et outils), retrait avec « Annuler ».
function Favoris({ favoris }) {
  const { notifier } = useToasts();

  // Retire un favori, avec possibilité de le remettre.
  function retirer(f) {
    basculerFavori(f);
    notifier('Retiré de Mon espace', {
      action: { libelle: 'Annuler', faire: () => basculerFavori(f) },
    });
  }

  return (
    <section id="favoris" className="conteneur scroll-mt-24 pb-20 sm:pb-28" aria-labelledby="favoris-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="favoris-titre" className="titre-section">
          Gardé pour plus tard
        </h2>
        <p className="intro-section">Les lectures et les outils que tu as mis de côté.</p>
      </div>
      {favoris.length === 0 ? (
        <EtatVide titre="Rien de gardé pour l’instant." texte="Sur une lecture ou un outil, touche « Garder pour plus tard » : tu le retrouveras ici.">
          <Link to="/explorer" className="btn btn-indigo">
            Explorer les thèmes
          </Link>
          <Link to="/outils" className="btn btn-contour">
            Voir les outils
          </Link>
        </EtatVide>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {favoris.map((f) => {
            const outil = f.type === 'exercice';
            return (
              <li key={`${f.type}-${f.slug}`} className="carte-interactive group relative flex items-start gap-4 p-5">
                <svg viewBox="0 0 40 40" className="mt-0.5 size-10 shrink-0 overflow-hidden rounded-lg" aria-hidden="true">
                  {outil ? <Motif type="chevrons" s={40} fond="var(--palm)" trame="var(--gold)" /> : <Motif type="bandesH" s={40} fond="var(--indigo)" trame="var(--lagoon)" />}
                </svg>
                <span className="grid grow gap-1 pr-8">
                  <Link to={outil ? `/exercices/${f.slug}` : `/articles/${f.slug}`} className="font-semibold after:absolute after:inset-0 after:content-[''] group-hover:text-indigo">
                    {f.titre || f.slug}
                  </Link>
                  <span className="text-[0.88rem] text-ink-soft">
                    {outil ? 'Outil' : 'Lecture'} · gardé le {formaterDate(f.date)}
                  </span>
                </span>
                <button type="button" className="btn-icone relative z-10 -mt-1 -mr-2 shrink-0" onClick={() => retirer(f)} aria-label={`Retirer « ${f.titre || f.slug} » de Mon espace`}>
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ───────────── Mes questions ───────────── */

// Codes de suivi gardés sur l'appareil (affiché seulement s'il y en a).
function MesQuestions() {
  const codes = codesLocaux.utiliser();
  const { notifier } = useToasts();
  if (codes.length === 0) return null;

  // Oublie un code sur cet appareil, avec « Annuler ».
  function oublier(c) {
    oublierCode(c.code);
    notifier('Code retiré de cet appareil', {
      action: { libelle: 'Annuler', faire: () => restaurerCode(c) },
    });
  }

  return (
    <section className="conteneur pb-20 sm:pb-28" aria-labelledby="mesq-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="mesq-titre" className="titre-section">
          Mes questions
        </h2>
        <p className="intro-section">Les codes de suivi que tu as choisi de garder sur ce téléphone.</p>
      </div>
      <ul className="grid max-w-[860px] gap-3">
        {codes.map((c) => (
          <li key={c.code} className="carte flex flex-wrap items-center gap-4 p-5">
            <KeyRound size={20} className="text-ink-soft" aria-hidden="true" />
            <span className="grid grow gap-0.5">
              <code className="font-display font-bold tracking-[0.06em]">{c.code}</code>
              {c.extrait && <span className="line-clamp-1 text-[0.92rem] text-ink-soft">{c.extrait}</span>}
            </span>
            <Link to="/questions#mes-questions" className="btn btn-contour btn-sm">
              Voir la réponse
            </Link>
            <button type="button" className="btn-icone" onClick={() => oublier(c)} aria-label={`Oublier le code ${c.code} sur cet appareil`}>
              <X size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────── Mes données ───────────── */

const TAILLES = [
  { valeur: 1, libelle: 'Normal' },
  { valeur: 1.125, libelle: 'Grand' },
  { valeur: 1.25, libelle: 'Très grand' },
];

const THEMES = [
  { valeur: 'jour', libelle: 'Jour', icone: Sun },
  { valeur: 'nuit', libelle: 'Nuit', icone: Moon },
  { valeur: null, libelle: 'Comme le téléphone', icone: Smartphone },
];

// Télécharge toutes les données Dhiki de l'appareil dans un fichier JSON.
function exporterDonnees() {
  const donnees = {};
  Object.keys(localStorage)
    .filter((k) => k.startsWith('dhiki_'))
    .forEach((k) => {
      try {
        donnees[k.replace('dhiki_', '')] = JSON.parse(localStorage.getItem(k));
      } catch {
        donnees[k.replace('dhiki_', '')] = localStorage.getItem(k);
      }
    });
  const fichier = new Blob([JSON.stringify({ exporteLe: new Date().toISOString(), source: 'Dhiki', donnees }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `dhiki-mes-donnees-${jourLocal()}.json`;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Section « Mes données » : ce qui est stocké, affichage, export, effacement.
function Donnees({ nb }) {
  const preferences = preferencesLocales.utiliser();
  const codes = codesLocaux.utiliser();
  const [confirmer, setConfirmer] = useState(false);
  const [compris, setCompris] = useState(false);
  const { notifier } = useToasts();

  // Enregistre une préférence d'affichage.
  const regler = (champ, valeur) => preferencesLocales.modifier((p) => ({ ...p, [champ]: valeur }));

  // Ferme la fenêtre de confirmation.
  function fermer() {
    setConfirmer(false);
    setCompris(false);
  }

  // Efface tout, définitivement.
  function effacer() {
    toutEffacer();
    fermer();
    notifier('Tout est effacé de cet appareil.');
  }

  const stocke = [
    { libelle: 'Jours de météo', n: nb.meteo },
    { libelle: 'Écrits', n: nb.ecrits },
    { libelle: 'Lectures et outils gardés', n: nb.favoris },
    { libelle: 'Codes de questions', n: codes.length },
  ];
  const rien = stocke.every((s) => s.n === 0);
  const champ = themeDe('anxiete');

  return (
    <section id="donnees" className="conteneur scroll-mt-24" aria-labelledby="donnees-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="donnees-titre" className="titre-section">
          Mes données
        </h2>
        <p className="intro-section">Tout reste sur cet appareil. Tu peux tout emporter, ou tout effacer, quand tu veux.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="relative grid content-start gap-6 overflow-hidden rounded-(--radius-panel) p-7 sm:p-9" style={{ background: champ.teinte, color: champ.encre }}>
          <p className="max-w-[22ch] font-display text-[1.5rem] leading-snug font-bold">Ce qui est gardé sur ce téléphone, et nulle part ailleurs</p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
            {stocke.map((s) => (
              <div key={s.libelle} className="grid gap-1 border-t-2 pt-3" style={{ borderColor: champ.accent }}>
                <dd className="order-first font-display text-[clamp(2.5rem,6vw,3.5rem)] leading-none font-bold tabular-nums">{s.n}</dd>
                <dt className="text-[0.92rem] opacity-80">{s.libelle}</dt>
              </div>
            ))}
          </dl>
          <p className="text-[0.95rem] opacity-85">
            Dhiki ne connaît ni ton nom, ni ton numéro, et ne reçoit rien de tout ça.{' '}
            <Link to="/confidentialite" className="font-semibold underline underline-offset-4">
              Comment on protège ta vie privée
            </Link>
          </p>
        </div>

        <div className="grid gap-4">
          <div className="carte grid gap-5 p-6 sm:p-7">
            <fieldset className="grid gap-3">
              <legend className="mb-3 flex items-center gap-2 font-semibold">
                <Sun size={18} aria-hidden="true" />
                Affichage
              </legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Thème de couleur">
                {THEMES.map(({ valeur, libelle, icone: Icone }) => (
                  <button key={libelle} type="button" role="radio" aria-checked={(preferences.theme ?? null) === valeur} className="puce" onClick={() => regler('theme', valeur)}>
                    <Icone size={16} aria-hidden="true" />
                    {libelle}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="grid gap-3">
              <legend className="mb-3 flex items-center gap-2 font-semibold">
                <Type size={18} aria-hidden="true" />
                Taille du texte
              </legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Taille du texte">
                {TAILLES.map((t) => (
                  <button key={t.valeur} type="button" role="radio" aria-checked={(preferences.tailleTexte ?? 1) === t.valeur} className="puce" onClick={() => regler('tailleTexte', t.valeur)}>
                    <span style={{ fontSize: `${t.valeur}em` }}>{t.libelle}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="carte grid gap-4 p-6 sm:grid-cols-2 sm:p-7">
            <div className="grid content-start gap-2">
              <p className="font-semibold">Emporter mes données</p>
              <p className="text-[0.95rem] text-ink-soft">Un fichier avec tout ce qui est ici. Il contient tes écrits : garde-le en lieu sûr.</p>
              <button type="button" className="btn btn-contour btn-sm mt-1 w-fit" onClick={exporterDonnees} disabled={rien}>
                <Download size={16} aria-hidden="true" />
                Télécharger (JSON)
              </button>
            </div>
            <div className="grid content-start gap-2">
              <p className="font-semibold">Tout effacer</p>
              <p className="text-[0.95rem] text-ink-soft">Tissu, écrits, favoris, codes et réglages. C’est définitif.</p>
              <button type="button" className="btn btn-contour btn-sm mt-1 w-fit" onClick={() => setConfirmer(true)} disabled={rien && !preferences.theme && (preferences.tailleTexte ?? 1) === 1}>
                <Trash2 size={16} aria-hidden="true" />
                Tout effacer…
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modale ouvert={confirmer} onFermer={fermer} titre="Tout effacer de cet appareil ?">
        <p className="text-ink-soft">Ces données n’existent nulle part ailleurs : une fois effacées, personne ne pourra les récupérer, pas même l’équipe Dhiki.</p>
        <ul className="mt-4 grid gap-1.5">
          {stocke
            .filter((s) => s.n > 0)
            .map((s) => (
              <li key={s.libelle} className="flex justify-between rounded-xl bg-surface-2 px-4 py-2.5">
                <span>{s.libelle}</span>
                <strong className="tabular-nums">{s.n}</strong>
              </li>
            ))}
          <li className="rounded-xl bg-surface-2 px-4 py-2.5">Tes réglages d’affichage</li>
        </ul>
        <p className="mt-4 text-[0.95rem] text-ink-soft">Conseil : télécharge d’abord tes données si tu veux garder tes écrits.</p>
        <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 accent-[var(--indigo)]" checked={compris} onChange={(e) => setCompris(e.target.checked)} />
          Je comprends que c’est définitif.
        </label>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn btn-discret" onClick={fermer}>
            Garder mes données
          </button>
          <button type="button" className="btn btn-indigo" onClick={effacer} disabled={!compris}>
            <Trash2 size={17} aria-hidden="true" />
            Tout effacer
          </button>
        </div>
      </Modale>

      <p className="mt-10 flex items-center gap-2 text-ink-soft">
        Envie de noter ta météo plus en détail&nbsp;?
        <Link to="/faire-le-point" className="lien inline-flex items-center gap-1">
          Faire le point
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </p>
    </section>
  );
}
