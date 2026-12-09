import { ChevronDown, Clock, Download, FileDown, LogOut, Moon, ShieldCheck, Smartphone, Sun, Trash2, Type, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import MeteoIcone from '../components/illustrations/Meteo.jsx';
import { Motif } from '../components/illustrations/Tissage.jsx';
import MonTissu from '../components/illustrations/MonTissu.jsx';
import ChoixMeteo from '../components/parcours/ChoixMeteo.jsx';
import { useToasts } from '../components/Toasts.jsx';
import { Chargement, EtatErreur, EtatVide, Modale } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { deconnecter, ouvrirCompte, supprimerCompte, useCompte } from '../lib/compte.js';
import { ecritsLocaux, supprimerEcrit, useEcrits } from '../lib/ecrits.js';
import { basculerFavori, favorisLocaux, jourLocal, meteoLocale, noterMeteo, preferencesLocales } from '../lib/local.js';
import { ACCUEILS, HUMEURS, humeurDe } from '../lib/meteo.js';
import { exporterEnPdf } from '../lib/pdf.js';
import { formaterDate } from '../lib/utils.js';

const ANCRES = [
  { id: 'tissu', libelle: 'Mon tissu' },
  { id: 'ecrits', libelle: 'Mes écrits' },
  { id: 'favoris', libelle: 'Gardé pour plus tard' },
  { id: 'questions', libelle: 'Mes questions' },
  { id: 'compte', libelle: 'Mon compte' },
];

// Page « Mon espace » : tout ce qui est personnel, gardé dans le compte.
export default function MonEspace() {
  const { statut, compte } = useCompte();
  if (statut === 'chargement') {
    return (
      <div className="conteneur py-16">
        <Chargement lignes={4} className="max-w-[620px]" />
      </div>
    );
  }
  return compte ? <Espace compte={compte} /> : <Invitation />;
}

// Sans compte : ce que l'espace garde, et les deux boutons.
function Invitation() {
  return (
    <section className="conteneur grid gap-6 pt-10 pb-28 sm:pt-16 lg:pb-16">
      <h1 className="text-[clamp(2.75rem,7vw,5rem)] leading-[1.04] font-bold">Mon espace</h1>
      <p className="max-w-[46ch] text-[1.15rem] text-ink-soft">Ton tissu, tes écrits, ce que tu gardes pour plus tard et les réponses à tes questions privées, au même endroit.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-indigo" onClick={() => ouvrirCompte('inscription')}>
          Créer mon compte
        </button>
        <button type="button" className="btn btn-contour" onClick={() => ouvrirCompte('connexion')}>
          Se connecter
        </button>
      </div>
    </section>
  );
}

// Avec un compte : toutes les sections.
function Espace({ compte }) {
  const ecrits = useEcrits();
  const favoris = favorisLocaux.utiliser();
  const meteo = meteoLocale.utiliser();
  const nb = { tissu: meteo.length, ecrits: ecrits.length, favoris: favoris.length };

  return (
    <div className="pb-28 lg:pb-8">
      <header className="conteneur grid gap-6 pt-10 pb-12 sm:pt-16 sm:pb-16">
        <h1 className="text-[clamp(2.75rem,7vw,5rem)] leading-[1.04] font-bold">Mon espace</h1>
        <p className="font-display text-[clamp(1.35rem,2.6vw,1.8rem)] leading-snug font-bold text-ink">Salut {compte.pseudo}.</p>
        <nav aria-label="Sections de Mon espace" className="border-t border-line pt-5">
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {ANCRES.map((a) => (
              <li key={a.id}>
                <a href={`#${a.id}`} className="inline-flex min-h-11 items-baseline gap-1.5 font-semibold underline decoration-line decoration-2 underline-offset-[6px] hover:text-indigo hover:decoration-current">
                  {a.libelle}
                  {nb[a.id] > 0 && <span className="inline-block text-[0.88rem] font-bold text-ink-faint tabular-nums">{nb[a.id]}</span>}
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
      <Compte compte={compte} />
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
        <p className="intro-section">Tes journaux, lettres et notes.</p>
      </div>

      {visibles.length === 0 ? (
        <EtatVide titre="Tu n’as encore rien écrit ici." texte="Écrire quelques lignes aide souvent à démêler ce qu’on ressent.">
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

// Questions privées du compte et leurs réponses.
function MesQuestions() {
  const { data: questions, error, loading, reload } = useApi('/compte/questions');

  return (
    <section id="questions" className="conteneur scroll-mt-24 pb-20 sm:pb-28" aria-labelledby="mesq-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="mesq-titre" className="titre-section">
          Mes questions
        </h2>
        <p className="intro-section">Tes questions privées et les réponses des pros. Elles s’effacent 90 jours après l’envoi.</p>
      </div>
      {error && <EtatErreur error={error} onRetry={reload} />}
      {loading && !questions && <Chargement lignes={3} className="max-w-[860px]" />}
      {questions?.length === 0 && (
        <EtatVide titre="Aucune question privée pour l’instant." texte="Un·e pro te répond en général sous 48 h.">
          <Link to="/questions?type=confidentielle" className="btn btn-indigo">
            Poser une question
          </Link>
        </EtatVide>
      )}
      {questions?.length > 0 && (
        <ul className="grid max-w-[860px] gap-3">
          {questions.map((q) => (
            <li key={q.id} className="grid gap-4 rounded-(--radius-card) bg-surface p-5 ring-1 ring-line sm:p-6">
              <p className="text-[0.9rem] text-ink-soft">Envoyée le {formaterDate(q.creeLe)}</p>
              <p className="font-semibold whitespace-pre-line">{q.contenu}</p>
              {q.reponse ? (
                <div className="border-l-[3px] border-palm pl-4">
                  <p className="flex items-center gap-1.5 text-[0.9rem] font-bold text-palm">
                    <ShieldCheck size={16} aria-hidden="true" />
                    Réponse d’un·e professionnel·le
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">{q.reponse}</p>
                </div>
              ) : (
                <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-4 py-3 text-ink-soft">
                  <Clock size={17} className="shrink-0" aria-hidden="true" />
                  Pas encore de réponse, en général sous 48 h.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ───────────── Mon compte ───────────── */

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

// Télécharge le contenu de Mon espace dans un fichier JSON.
function exporterDonnees() {
  const donnees = { meteo: meteoLocale.lire(), ecrits: ecritsLocaux.lire(), favoris: favorisLocaux.lire() };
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

// Section « Mon compte » : affichage, export, déconnexion et suppression du compte.
function Compte({ compte }) {
  const preferences = preferencesLocales.utiliser();
  const [confirmer, setConfirmer] = useState(false);
  const [compris, setCompris] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const { notifier } = useToasts();

  // Enregistre une préférence d'affichage.
  const regler = (champ, valeur) => preferencesLocales.modifier((p) => ({ ...p, [champ]: valeur }));

  // Ferme la fenêtre de confirmation.
  function fermer() {
    setConfirmer(false);
    setCompris(false);
  }

  // Supprime le compte et tout son contenu.
  async function supprimer() {
    setEnvoi(true);
    try {
      await supprimerCompte();
      notifier('Ton compte est supprimé.');
    } catch {
      setEnvoi(false);
      notifier('La suppression n’a pas marché. Réessaie.', { erreur: true });
    }
  }

  return (
    <section id="compte" className="conteneur scroll-mt-24" aria-labelledby="compte-titre">
      <div className="mb-8 grid gap-3">
        <h2 id="compte-titre" className="titre-section">
          Mon compte
        </h2>
        <p className="intro-section">
          {compte.pseudo} · {compte.email}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="carte grid content-start gap-5 p-6 sm:p-7">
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

        <div className="carte grid content-start gap-5 p-6 sm:p-7">
          <div className="grid gap-2">
            <p className="font-semibold">Emporter mes données</p>
            <p className="text-[0.95rem] text-ink-soft">Un fichier avec ta météo, tes écrits et tes favoris.</p>
            <button type="button" className="btn btn-contour btn-sm mt-1 w-fit" onClick={exporterDonnees}>
              <Download size={16} aria-hidden="true" />
              Télécharger (JSON)
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-contour btn-sm" onClick={deconnecter}>
              <LogOut size={16} aria-hidden="true" />
              Se déconnecter
            </button>
            <button type="button" className="btn btn-discret btn-sm" onClick={() => setConfirmer(true)}>
              <Trash2 size={16} aria-hidden="true" />
              Supprimer mon compte
            </button>
          </div>
          <Link to="/confidentialite" className="lien w-fit text-[0.95rem]">
            Comment on protège tes données
          </Link>
        </div>
      </div>

      <Modale ouvert={confirmer} onFermer={fermer} titre="Supprimer ton compte ?">
        <p className="text-ink-soft">Ton tissu, tes écrits, tes favoris et tes questions seront effacés pour toujours. Personne ne pourra les récupérer.</p>
        <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5 accent-[var(--indigo)]" checked={compris} onChange={(e) => setCompris(e.target.checked)} />
          Je comprends que c’est définitif.
        </label>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn btn-discret" onClick={fermer}>
            Annuler
          </button>
          <button type="button" className="btn btn-indigo" onClick={supprimer} disabled={!compris || envoi}>
            <Trash2 size={17} aria-hidden="true" />
            {envoi ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </Modale>
    </section>
  );
}
