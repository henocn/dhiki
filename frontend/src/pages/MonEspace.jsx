import { ChevronDown, Download, FileDown, LogOut, ShieldCheck, Trash2, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import MeteoIcone from '../components/illustrations/Meteo.jsx';
import { Motif } from '../components/illustrations/Tissage.jsx';
import MonTissu from '../components/illustrations/MonTissu.jsx';
import ChoixMeteo from '../components/parcours/ChoixMeteo.jsx';
import { useToasts } from '../components/Toasts.jsx';
import { Chargement, EtatErreur, Modale } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { deconnecter, ouvrirCompte, supprimerCompte, useCompte } from '../lib/compte.js';
import { ecritsLocaux, supprimerEcrit, useEcrits } from '../lib/ecrits.js';
import { basculerFavori, favorisLocaux, jourLocal, meteoLocale, noterMeteo, preferencesLocales } from '../lib/local.js';
import { HUMEURS, humeurDe } from '../lib/meteo.js';
import { exporterEnPdf } from '../lib/pdf.js';
import { formaterDate } from '../lib/utils.js';

// Page « Mon espace » : tout ce qui est personnel, gardé sur ce téléphone et, avec un compte, synchronisé.
export default function MonEspace() {
  const { statut, compte } = useCompte();
  if (statut === 'chargement') {
    return (
      <div className="conteneur py-16">
        <Chargement lignes={4} className="max-w-[620px]" />
      </div>
    );
  }
  return compte ? <Espace compte={compte} /> : <EspaceLocal />;
}

// Sans compte : le même espace, gardé sur ce téléphone, et une invitation (facultative) à le synchroniser.
function EspaceLocal() {
  return (
    <div className="conteneur grid gap-6 pt-10 pb-28 sm:pt-14 lg:pb-16">
      <div className="grid gap-2">
        <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-tight font-bold">Mon espace</h1>
        <p className="max-w-[52ch] text-[1.05rem] text-ink-soft">Ton tissu, tes écrits et ce que tu gardes pour plus tard restent sur ce téléphone. Pas besoin de compte.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <Tissu />
          <Ecrits />
        </div>
        <div className="grid gap-6">
          <Synchroniser />
          <Favoris />
        </div>
      </div>
    </div>
  );
}

// Bloc « Retrouver mon espace ailleurs » : le compte sert à synchroniser et à recevoir les réponses privées.
function Synchroniser() {
  return (
    <Bloc id="compte" titre="Retrouver mon espace ailleurs">
      <p className="-mt-1 text-ink-soft">Avec un compte, ton espace te suit sur un autre téléphone, et les réponses à tes questions privées arrivent ici.</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" className="btn btn-indigo btn-sm min-h-11" onClick={() => ouvrirCompte('inscription')}>
          Créer mon compte
        </button>
        <button type="button" className={petitLien} onClick={() => ouvrirCompte('connexion')}>
          J’ai déjà un compte
        </button>
      </div>
      <p className="text-[0.92rem] text-ink-soft">
        Téléphone partagé&nbsp;?{' '}
        <Link to="/navigation-sure" className="lien">
          Effacer mes traces
        </Link>
      </p>
    </Bloc>
  );
}

// Avec un compte : deux colonnes sur ordinateur (le quotidien à gauche, le reste à droite).
function Espace({ compte }) {
  return (
    <div className="conteneur grid gap-6 pt-10 pb-28 sm:pt-14 lg:pb-16">
      <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-tight font-bold">Salut {compte.pseudo}.</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <Tissu />
          <MesQuestions />
          <Ecrits />
        </div>
        <div className="grid gap-6">
          <Favoris />
          <Compte compte={compte} />
        </div>
      </div>
    </div>
  );
}

// Carte commune à toutes les sections : titre, élément à droite (compteur ou lien), contenu.
function Bloc({ id, titre, droite, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-titre`} className="carte grid scroll-mt-24 content-start gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-titre`} className="font-display text-[1.3rem] font-bold">
          {titre}
        </h2>
        {droite}
      </div>
      {children}
    </section>
  );
}

const petitLien = 'lien text-[0.92rem]';

/* ───────────── Mon tissu ───────────── */

// Section « Mon tissu » : la météo du jour, puis 8 semaines tissées et la légende.
function Tissu() {
  const entrees = meteoLocale.utiliser();
  const [changer, setChanger] = useState(false);
  const aujourdhui = entrees.find((e) => e.jour === jourLocal());
  const humeurDuJour = humeurDe(aujourdhui?.humeur);
  const mois = jourLocal().slice(0, 7);
  const jours = entrees.filter((e) => e.jour?.startsWith(mois)).length;

  // Note (ou change) la météo du jour.
  function choisir(id) {
    noterMeteo({ humeur: id });
    setChanger(false);
  }

  return (
    <Bloc id="tissu" titre="Mon tissu" droite={jours > 0 && <span className="text-[0.92rem] text-ink-soft">{jours} jour{jours > 1 ? 's' : ''} ce mois-ci</span>}>
      {humeurDuJour && !changer ? (
        <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-3">
          <MeteoIcone icone={humeurDuJour.icone} couleur={humeurDuJour.couleur} taille={34} />
          <p className="grow">
            <span className="text-ink-soft">Aujourd’hui&nbsp;:</span> <strong>{humeurDuJour.libelle}</strong>
          </p>
          <button type="button" className={petitLien} onClick={() => setChanger(true)}>
            Changer
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold">Quel temps fait-il à l’intérieur aujourd’hui&nbsp;?</p>
            {changer && (
              <button type="button" className={petitLien} onClick={() => setChanger(false)}>
                Annuler
              </button>
            )}
          </div>
          <ChoixMeteo valeur={aujourdhui?.humeur ?? null} onChoisir={choisir} libelle="Ta météo du jour" />
        </div>
      )}

      {entrees.length > 0 && (
        <>
          <MonTissu entrees={entrees} jours={56} colonnes={14} taille={30} className="hidden w-full sm:block" />
          <MonTissu entrees={entrees} jours={56} colonnes={7} taille={34} className="w-full sm:hidden" />
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Légende des couleurs">
            {HUMEURS.map((h) => (
              <li key={h.id} className="flex items-center gap-1.5 text-[0.85rem] text-ink-soft">
                <span className="size-2.5 rounded-[3px]" style={{ background: h.couleur }} aria-hidden="true" />
                {h.libelle}
              </li>
            ))}
          </ul>
        </>
      )}
    </Bloc>
  );
}

/* ───────────── Mes questions ───────────── */

// Questions privées du compte et leurs réponses.
function MesQuestions() {
  const { data: questions, error, loading, reload } = useApi('/compte/questions');
  const poser = (
    <Link to="/questions?type=confidentielle" className={petitLien}>
      Poser une question
    </Link>
  );

  return (
    <Bloc id="questions" titre="Mes questions" droite={questions?.length > 0 && poser}>
      {error && <EtatErreur error={error} onRetry={reload} />}
      {loading && !questions && <Chargement lignes={2} />}
      {questions?.length === 0 && <p className="text-ink-soft">Aucune question privée pour l’instant. {poser}</p>}
      {questions?.length > 0 && (
        <>
          <ul className="grid divide-y divide-line">
            {questions.map((q) => (
              <li key={q.id} className="grid gap-2.5 py-4 first:pt-0 last:pb-0">
                <p className="text-[0.85rem] text-ink-faint">{formaterDate(q.creeLe)}</p>
                <p className="font-semibold whitespace-pre-line">{q.contenu}</p>
                {q.reponse ? (
                  <div className="border-l-[3px] border-palm pl-4">
                    <p className="flex items-center gap-1.5 text-[0.88rem] font-bold text-palm">
                      <ShieldCheck size={15} aria-hidden="true" />
                      Réponse d’un·e pro
                    </p>
                    <p className="mt-1 whitespace-pre-line">{q.reponse}</p>
                  </div>
                ) : (
                  <p className="text-[0.92rem] text-ink-soft">En attente de réponse, en général sous 48 h.</p>
                )}
              </li>
            ))}
          </ul>
          <p className="text-[0.85rem] text-ink-faint">Effacées 90 jours après l’envoi.</p>
        </>
      )}
    </Bloc>
  );
}

/* ───────────── Mes écrits ───────────── */

// Un écrit dépliable : aperçu, texte complet, export PDF et suppression.
function Ecrit({ ecrit, onSupprimer }) {
  const [ouvert, setOuvert] = useState(false);
  const id = useId();
  const { notifier } = useToasts();
  return (
    <li>
      <button type="button" className="flex w-full cursor-pointer items-start gap-3 py-3 text-left" aria-expanded={ouvert} aria-controls={id} onClick={() => setOuvert((o) => !o)}>
        <span className="grid grow gap-0.5">
          <span className="flex flex-wrap items-baseline gap-x-3">
            <strong>{ecrit.label}</strong>
            <span className="text-[0.85rem] text-ink-faint">{formaterDate(ecrit.date)}</span>
          </span>
          {!ouvert && <span className="line-clamp-1 text-ink-soft">{ecrit.contenu}</span>}
        </span>
        <ChevronDown size={20} className={`mt-0.5 shrink-0 text-ink-soft transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={id} hidden={!ouvert} className="pb-4">
        <p className="max-w-[65ch] leading-[1.75] whitespace-pre-line">{ecrit.contenu}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-contour btn-sm"
            onClick={() => {
              if (!exporterEnPdf(ecrit.label, ecrit.contenu, ecrit.date)) notifier('La fenêtre d’impression a été bloquée. Autorise les fenêtres pour ce site.', { erreur: true });
            }}
          >
            <FileDown size={16} aria-hidden="true" />
            PDF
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
function Ecrits() {
  const ecrits = useEcrits();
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
    <Bloc id="ecrits" titre="Mes écrits" droite={visibles.length > 0 && <span className="text-[0.92rem] text-ink-soft">{visibles.length}</span>}>
      {visibles.length === 0 ? (
        <p className="text-ink-soft">
          Rien d’écrit pour l’instant.{' '}
          <Link to="/exercices/journal" className={petitLien}>
            Écrire dans le journal
          </Link>
        </p>
      ) : (
        <>
          {labels.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les écrits">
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
          <ul className="-my-3 grid divide-y divide-line">
            {liste.map((e) => (
              <Ecrit key={e.id} ecrit={e} onSupprimer={supprimer} />
            ))}
          </ul>
        </>
      )}
    </Bloc>
  );
}

/* ───────────── Gardé pour plus tard ───────────── */

// Favoris (lectures et outils), retrait avec « Annuler ».
function Favoris() {
  const favoris = favorisLocaux.utiliser();
  const { notifier } = useToasts();

  // Retire un favori, avec possibilité de le remettre.
  function retirer(f) {
    basculerFavori(f);
    notifier('Retiré de Mon espace', {
      action: { libelle: 'Annuler', faire: () => basculerFavori(f) },
    });
  }

  return (
    <Bloc id="favoris" titre="Gardé pour plus tard" droite={favoris.length > 0 && <span className="text-[0.92rem] text-ink-soft">{favoris.length}</span>}>
      {favoris.length === 0 ? (
        <p className="text-ink-soft">Touche « Garder pour plus tard » sur une lecture ou un outil pour le retrouver ici.</p>
      ) : (
        <ul className="-my-2.5 grid divide-y divide-line">
          {favoris.map((f) => {
            const outil = f.type === 'exercice';
            return (
              <li key={`${f.type}-${f.slug}`} className="group relative flex items-center gap-3 py-2.5">
                <svg viewBox="0 0 40 40" className="size-8 shrink-0 overflow-hidden rounded-lg" aria-hidden="true">
                  {outil ? <Motif type="chevrons" s={40} fond="var(--palm)" trame="var(--gold)" /> : <Motif type="bandesH" s={40} fond="var(--indigo)" trame="var(--lagoon)" />}
                </svg>
                <span className="grid grow">
                  <Link to={outil ? `/exercices/${f.slug}` : `/articles/${f.slug}`} className="leading-snug font-semibold after:absolute after:inset-0 after:content-[''] group-hover:text-indigo">
                    {f.titre || f.slug}
                  </Link>
                  <span className="text-[0.85rem] text-ink-faint">{outil ? 'Outil' : 'Lecture'}</span>
                </span>
                <button type="button" className="btn-icone relative z-10 -mr-2 shrink-0" onClick={() => retirer(f)} aria-label={`Retirer « ${f.titre || f.slug} » de Mon espace`}>
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Bloc>
  );
}

/* ───────────── Mon compte ───────────── */

const THEMES = [
  { valeur: 'jour', libelle: 'Jour' },
  { valeur: 'nuit', libelle: 'Nuit' },
  { valeur: null, libelle: 'Auto' },
];

const TAILLES = [
  { valeur: 1, libelle: 'Normal' },
  { valeur: 1.125, libelle: 'Grand' },
  { valeur: 1.25, libelle: 'Très grand' },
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

// Une ligne de réglage : libellé et puces au choix.
function Reglage({ libelle, options, valeur, onChoisir }) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label={libelle}>
      <p className="text-[0.9rem] font-semibold">{libelle}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.libelle} type="button" role="radio" aria-checked={valeur === o.valeur} className="puce" onClick={() => onChoisir(o.valeur)}>
            {o.libelle}
          </button>
        ))}
      </div>
    </div>
  );
}

// Section « Mon compte » : e-mail, affichage, export, déconnexion et suppression.
function Compte({ compte }) {
  const preferences = preferencesLocales.utiliser();
  const [confirmer, setConfirmer] = useState(false);
  const [compris, setCompris] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const { notifier } = useToasts();

  // Enregistre une préférence d'affichage.
  const regler = (champ) => (valeur) => preferencesLocales.modifier((p) => ({ ...p, [champ]: valeur }));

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
    <Bloc id="compte" titre="Mon compte">
      <p className="-mt-2 truncate text-[0.92rem] text-ink-soft">{compte.email}</p>
      <Reglage libelle="Thème" options={THEMES} valeur={preferences.theme ?? null} onChoisir={regler('theme')} />
      <Reglage libelle="Taille du texte" options={TAILLES} valeur={preferences.tailleTexte ?? 1} onChoisir={regler('tailleTexte')} />
      <div className="mt-1 flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="button" className="btn btn-contour btn-sm" onClick={exporterDonnees}>
          <Download size={16} aria-hidden="true" />
          Mes données
        </button>
        <button type="button" className="btn btn-contour btn-sm" onClick={deconnecter}>
          <LogOut size={16} aria-hidden="true" />
          Se déconnecter
        </button>
        <button type="button" className="btn btn-discret btn-sm" onClick={() => setConfirmer(true)}>
          <Trash2 size={16} aria-hidden="true" />
          Supprimer mon compte
        </button>
      </div>

      <Modale ouvert={confirmer} onFermer={fermer} titre="Supprimer ton compte ?">
        <p className="text-ink-soft">Ton tissu, tes écrits, tes favoris et tes questions seront effacés pour toujours.</p>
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
    </Bloc>
  );
}
