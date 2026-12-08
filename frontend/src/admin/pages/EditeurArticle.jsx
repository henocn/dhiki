import { Archive, ArrowLeft, CheckCircle2, ExternalLink, History, RotateCcw, Save } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useToasts } from '../../components/Toasts.jsx';
import { api, erreursParChamp, messageErreur } from '../api.js';
import { Erreur, Info, Interrupteur, PastilleStatut, SqueletteListe } from '../composants.jsx';
import { useTitre } from '../contextes.jsx';
import EditeurTexte, { estVide, nettoyerHtml } from '../EditeurTexte.jsx';
import { useDonnees, useMaintenant } from '../hooks.js';
import { BASE, chiffre, dateCourte, ilYa, urlSite } from '../outils.js';
import { useSession } from '../session.jsx';

const STATUTS = [
  { valeur: 'brouillon', libelle: 'Brouillon', aide: 'Visible seulement par l’équipe.' },
  { valeur: 'relecture', libelle: 'À relire', aide: 'Prêt, en attente d’une relecture.' },
  { valeur: 'publie', libelle: 'En ligne', aide: 'Visible par tout le monde sur le site.' },
];

const VIDE = { titre: '', rubrique: '', description: '', corpsHtml: '', statut: 'brouillon', enVedette: false };

// Clé de la copie de secours locale d'un article (contenu public, sans donnée personnelle).
function cleSecours(id) {
  return `dhiki-admin-article-${id ?? 'nouveau'}`;
}

// Lit la copie de secours enregistrée sur l'appareil.
function lireSecours(id) {
  try {
    return JSON.parse(localStorage.getItem(cleSecours(id)) ?? 'null');
  } catch {
    return null;
  }
}

// Formulaire d'un article à partir de l'objet renvoyé par l'API.
function versFormulaire(a) {
  return {
    titre: a.titre ?? '',
    rubrique: a.rubrique?.slug ?? '',
    description: a.description ?? '',
    corpsHtml: a.corpsHtml ?? '',
    statut: a.statut ?? 'brouillon',
    enVedette: Boolean(a.enVedette),
  };
}

// Compare deux formulaires (le HTML est comparé une fois nettoyé).
function identiques(a, b) {
  return (
    a.titre === b.titre &&
    a.rubrique === b.rubrique &&
    a.description === b.description &&
    a.statut === b.statut &&
    a.enVedette === b.enVedette &&
    (a.corpsHtml === b.corpsHtml || nettoyerHtml(a.corpsHtml) === nettoyerHtml(b.corpsHtml))
  );
}

// Choix du statut en trois boutons.
function ChoixStatut({ valeur, onChange }) {
  const id = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-semibold">Visibilité</legend>
      {STATUTS.map((s) => (
        <label key={s.valeur} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${valeur === s.valeur ? 'border-indigo bg-indigo-tint/50' : 'border-line hover:border-ink-soft'}`}>
          <input type="radio" name={id} value={s.valeur} checked={valeur === s.valeur} onChange={() => onChange(s.valeur)} className="mt-1 size-4 accent-[var(--indigo)]" />
          <span>
            <span className="block font-semibold">{s.libelle}</span>
            <span className="block text-[0.85rem] text-ink-soft">{s.aide}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

// Écran d'écriture et de modification d'un article.
export default function EditeurArticle() {
  const { id: idParam } = useParams();
  const nouveau = !idParam || idParam === 'nouveau';
  const id = nouveau ? null : Number(idParam);
  const article = useDonnees(nouveau ? null : `/articles/${id}`);
  if (!nouveau && !article.data) {
    return (
      <EnveloppeChargement titre="Article">
        {article.erreur ? <Erreur erreur={article.erreur} onReessayer={article.recharger} /> : <SqueletteListe lignes={5} hauteur="h-16" />}
      </EnveloppeChargement>
    );
  }
  return <Formulaire key={id ?? 'nouveau'} id={id} article={nouveau ? null : article.data} />;
}

// Écran d'attente (titre de page compris).
function EnveloppeChargement({ titre, children }) {
  useTitre(titre);
  return <div className="mx-auto max-w-[1100px]">{children}</div>;
}

// Formulaire complet de l'article (chargé une fois l'article reçu).
function Formulaire({ id, article: initial }) {
  const { utilisateur } = useSession();
  const { notifier } = useToasts();
  const navigate = useNavigate();
  const maintenant = useMaintenant(30_000);
  const rubriques = useDonnees('/rubriques');
  const [article, setArticle] = useState(initial);
  const [enregistre, setEnregistre] = useState(() => (initial ? versFormulaire(initial) : VIDE));
  const [form, setForm] = useState(enregistre);
  const [versionCorps, setVersionCorps] = useState(0);
  const [erreurs, setErreurs] = useState({});
  const [enCours, setEnCours] = useState(false);
  const [secours, setSecours] = useState(() => {
    const s = lireSecours(id);
    if (!s?.form) return null;
    const base = initial ? versFormulaire(initial) : VIDE;
    const plusRecent = !initial || new Date(s.quand) > new Date(initial.modifieLe);
    return plusRecent && !identiques(s.form, base) ? s : null;
  });
  const idTitre = useId();
  const idContenu = useId();
  const champTitre = useRef(null);

  useTitre(form.titre ? form.titre : id ? 'Article' : 'Nouvel article');
  const modifie = useMemo(() => !identiques(form, enregistre), [form, enregistre]);

  // Met à jour un champ du formulaire.
  const changer = useCallback((champ, valeur) => {
    setForm((f) => ({ ...f, [champ]: valeur }));
    setErreurs((e) => ({ ...e, [champ]: undefined, _: undefined }));
  }, []);
  const changerCorps = useCallback((html) => changer('corpsHtml', html), [changer]);

  // Copie de secours sur l'appareil, au fil de la frappe (effacée après l'enregistrement).
  useEffect(() => {
    if (!modifie || secours) return undefined;
    const minuteur = setTimeout(() => {
      try {
        localStorage.setItem(cleSecours(id), JSON.stringify({ form, quand: new Date().toISOString() }));
      } catch {
        /* stockage plein ou indisponible */
      }
    }, 800);
    return () => clearTimeout(minuteur);
  }, [form, modifie, id, secours]);

  // Prévient avant de fermer l'onglet avec des modifications non enregistrées.
  useEffect(() => {
    if (!modifie) return undefined;
    const avertir = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avertir);
    return () => window.removeEventListener('beforeunload', avertir);
  }, [modifie]);

  // Vérifie le formulaire avant l'envoi.
  function verifier() {
    const e = {};
    if (form.titre.trim().length < 3) e.titre = 'Le titre doit contenir au moins 3 caractères.';
    if (!form.rubrique) e.rubrique = 'Choisis une rubrique.';
    if (estVide(form.corpsHtml)) e.corpsHtml = 'L’article est vide : écris au moins quelques phrases.';
    setErreurs(e);
    if (e.titre) champTitre.current?.focus();
    return Object.keys(e).length === 0;
  }

  // Enregistre l'article (création ou mise à jour complète).
  async function enregistrer(event) {
    event?.preventDefault();
    if (enCours || !verifier()) return;
    setEnCours(true);
    const corps = {
      titre: form.titre.trim(),
      rubrique: form.rubrique,
      corpsHtml: nettoyerHtml(form.corpsHtml),
      description: form.description.trim() || null,
      enVedette: form.enVedette,
    };
    if (STATUTS.some((s) => s.valeur === form.statut)) corps.statut = form.statut;
    try {
      const maj = id ? await api.put(`/articles/${id}`, corps) : await api.post('/articles', corps);
      try {
        localStorage.removeItem(cleSecours(id));
      } catch {
        /* rien à faire */
      }
      const publie = maj.statut === 'publie' && enregistre.statut !== 'publie';
      notifier(publie ? 'Article publié : il est en ligne' : 'Article enregistré');
      if (!id) {
        navigate(`${BASE}/articles/${maj.id}`, { replace: true });
        return;
      }
      setArticle(maj);
      const nouveauForm = { ...versFormulaire(maj), corpsHtml: form.corpsHtml };
      setEnregistre(nouveauForm);
      setForm(nouveauForm);
    } catch (e) {
      const parChamp = erreursParChamp(e);
      if (e.code === 'UNKNOWN_RUBRIQUE') parChamp.rubrique = 'Cette rubrique n’existe plus. Choisis-en une autre.';
      setErreurs(Object.keys(parChamp).length ? parChamp : { _: messageErreur(e) });
    } finally {
      setEnCours(false);
    }
  }

  // Ctrl+S enregistre, partout sur l'écran.
  useEffect(() => {
    const surTouche = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        document.getElementById('bouton-enregistrer-article')?.click();
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, []);

  // Change le statut sans toucher au reste (archiver, restaurer), avec « Annuler ».
  async function changerStatut(statut, message, { annulation = false } = {}) {
    const precedent = article.statut;
    try {
      const maj = await api.patch(`/articles/${id}`, { statut });
      setArticle(maj);
      setEnregistre((e) => ({ ...e, statut: maj.statut, enVedette: maj.enVedette }));
      setForm((f) => ({ ...f, statut: maj.statut, enVedette: maj.enVedette }));
      if (!annulation) notifier(message, { action: { libelle: 'Annuler', faire: () => changerStatut(precedent, '', { annulation: true }) } });
    } catch (e) {
      notifier(messageErreur(e), { erreur: true });
    }
  }

  // Reprend la copie de secours locale.
  function reprendre() {
    setForm(secours.form);
    setVersionCorps((v) => v + 1);
    setSecours(null);
  }

  // Ignore (et efface) la copie de secours locale.
  function ignorer() {
    try {
      localStorage.removeItem(cleSecours(id));
    } catch {
      /* rien à faire */
    }
    setSecours(null);
  }

  const archive = article?.statut === 'archive';
  const lienPublic = article?.statut === 'publie' && article.slug ? urlSite(`/articles/${article.slug}`) : null;
  const etatEnregistrement = enCours ? 'Enregistrement…' : modifie ? 'Modifications non enregistrées' : article ? `Enregistré ${ilYa(article.modifieLe, maintenant)}` : 'Pas encore enregistré';

  return (
    <form onSubmit={enregistrer} className="mx-auto max-w-[1180px] pb-20 lg:pb-0" noValidate>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link to={`${BASE}/articles`} className="btn btn-discret btn-sm -ml-2">
          <ArrowLeft size={18} aria-hidden="true" />
          Tous les articles
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-[0.88rem] ${modifie ? 'font-semibold text-ink' : 'text-ink-soft'}`} aria-live="polite">
            {!modifie && article && !enCours && <CheckCircle2 size={15} aria-hidden="true" className="mr-1 inline text-palm" />}
            {etatEnregistrement}
          </span>
          {lienPublic && (
            <a href={lienPublic} target="_blank" rel="noreferrer" className="btn btn-contour btn-sm">
              <ExternalLink size={16} aria-hidden="true" />
              Voir sur le site
            </a>
          )}
          <button id="bouton-enregistrer-article" type="submit" className="btn btn-indigo btn-sm" disabled={enCours || (!modifie && Boolean(article))}>
            <Save size={17} aria-hidden="true" />
            {form.statut === 'publie' && enregistre.statut !== 'publie' ? 'Publier' : 'Enregistrer'}
          </button>
        </div>
      </div>

      {secours && (
        <div role="status" className="mb-5 flex flex-wrap items-center gap-3 rounded-(--radius-card) border border-gold bg-gold-tint px-4 py-3">
          <History size={20} aria-hidden="true" className="shrink-0" />
          <p className="flex-1 font-medium">Tu as des modifications non enregistrées de {ilYa(secours.quand, maintenant)} sur cet appareil.</p>
          <button type="button" className="btn btn-indigo btn-sm" onClick={reprendre}>
            Les reprendre
          </button>
          <button type="button" className="btn btn-discret btn-sm" onClick={ignorer}>
            Ignorer
          </button>
        </div>
      )}

      {archive && (
        <div role="status" className="mb-5 flex flex-wrap items-center gap-3 rounded-(--radius-card) bg-surface-2 px-4 py-3">
          <Archive size={20} aria-hidden="true" className="shrink-0 text-ink-soft" />
          <p className="flex-1 font-medium">Cet article est archivé : il n’apparaît plus sur le site.</p>
          <button type="button" className="btn btn-contour btn-sm" onClick={() => changerStatut('brouillon', 'Article restauré en brouillon')}>
            <RotateCcw size={16} aria-hidden="true" />
            Restaurer en brouillon
          </button>
        </div>
      )}

      {erreurs._ && (
        <div role="alert" className="mb-5 rounded-2xl border border-clay/30 bg-clay-tint px-4 py-3 font-medium">
          {erreurs._}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="grid gap-5">
          <div className="grid gap-1.5">
            <label htmlFor={idTitre} className="sr-only">
              Titre de l’article
            </label>
            <textarea
              id={idTitre}
              ref={champTitre}
              rows={1}
              value={form.titre}
              onChange={(e) => changer('titre', e.target.value.replace(/\n/g, ' '))}
              placeholder="Titre de l’article"
              maxLength={160}
              className="field-sizing-content w-full resize-none bg-transparent font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.1] font-bold tracking-[-0.02em] text-ink outline-none placeholder:text-ink-faint focus-visible:outline-none"
              aria-invalid={erreurs.titre ? true : undefined}
              autoFocus={!id}
            />
            {erreurs.titre && (
              <p role="alert" className="text-[0.9rem] font-medium text-clay">
                {erreurs.titre}
              </p>
            )}
          </div>

          <label className="champ">
            <span>
              Résumé <span className="font-normal text-ink-faint">(facultatif)</span>
            </span>
            <textarea className="saisie min-h-[84px] resize-y" value={form.description} onChange={(e) => changer('description', e.target.value)} maxLength={300} placeholder="Une ou deux phrases qui donnent envie de lire." />
            <span className="flex justify-between gap-3 text-[0.84rem] font-normal text-ink-soft">
              <span>{erreurs.description || 'Laisse vide : il sera créé à partir du début de l’article.'}</span>
              <span className="text-ink-faint">{form.description.length} / 300</span>
            </span>
          </label>

          <div className="grid gap-1.5">
            <p id={idContenu} className="font-semibold">
              Contenu
            </p>
            <EditeurTexte key={versionCorps} initial={form.corpsHtml} onChange={changerCorps} labelledBy={idContenu} invalide={Boolean(erreurs.corpsHtml)} />
            {erreurs.corpsHtml && (
              <p role="alert" className="text-[0.9rem] font-medium text-clay">
                {erreurs.corpsHtml}
              </p>
            )}
          </div>
        </div>

        <aside className="grid gap-5 lg:sticky lg:top-24">
          <div className="carte grid gap-5 p-5">
            {!archive && <ChoixStatut valeur={form.statut} onChange={(v) => changer('statut', v)} />}
            <label className="champ">
              <span>Rubrique</span>
              <select className="saisie" value={form.rubrique} onChange={(e) => changer('rubrique', e.target.value)} aria-invalid={erreurs.rubrique ? true : undefined}>
                <option value="">Choisir une rubrique…</option>
                {(rubriques.data ?? []).map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.nom}
                    {r.statut !== 'publie' ? ' (pas encore en ligne)' : ''}
                  </option>
                ))}
              </select>
              {erreurs.rubrique && <span className="text-[0.88rem] font-medium text-clay">{erreurs.rubrique}</span>}
            </label>
            {!archive && (
              <Interrupteur coche={form.enVedette} onChange={(v) => changer('enVedette', v)} libelle="Mettre en avant" description="L’article apparaît sur la page d’accueil du site." />
            )}
          </div>

          <div className="carte grid gap-4 p-5">
            <dl className="grid gap-4">
              <Info libelle="Écrit par">{article ? (article.auteur?.nom ?? 'Équipe Dhiki') : `Toi (${utilisateur.nom})`}</Info>
              {article && (
                <>
                  <Info libelle="Statut actuel">
                    <PastilleStatut type="article" statut={article.statut} />
                  </Info>
                  {article.publieLe && <Info libelle="Publié le">{dateCourte(article.publieLe)}</Info>}
                  <Info libelle="Lecture">
                    {article.dureeLectureMin} min · {chiffre(article.nbLectures)} lectures · {chiffre(article.nbUtiles)} « utile »
                  </Info>
                  <Info libelle="Adresse">
                    <span className="break-all text-[0.9rem] text-ink-soft">/articles/{article.slug}</span>
                  </Info>
                </>
              )}
            </dl>
            {article && !archive && (
              <button type="button" className="btn btn-discret btn-sm justify-start text-ink-soft" onClick={() => changerStatut('archive', 'Article archivé')}>
                <Archive size={16} aria-hidden="true" />
                Archiver l’article
              </button>
            )}
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <button type="submit" className="btn btn-indigo w-full" disabled={enCours || (!modifie && Boolean(article))}>
          <Save size={18} aria-hidden="true" />
          {enCours ? 'Enregistrement…' : modifie || !article ? (form.statut === 'publie' && enregistre.statut !== 'publie' ? 'Publier' : 'Enregistrer') : 'Tout est enregistré'}
        </button>
      </div>
    </form>
  );
}
