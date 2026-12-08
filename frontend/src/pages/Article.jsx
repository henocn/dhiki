import { ArrowLeft, ArrowRight, Clock, Headphones, HeartHandshake, Pause, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useLectureVocale } from '../components/contenus/useLectureVocale.js';
import Embleme from '../components/illustrations/Emblemes.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { Auteur, BoutonFavori, CarteOutil, Chargement, EtatErreur, LigneArticle } from '../components/ui.jsx';
import { api, useApi } from '../lib/api.js';
import { creerMagasin, preferencesLocales } from '../lib/local.js';
import { themeDe } from '../lib/themes.js';

// Tailles de texte proposées (multiplicateur de la taille de lecture).
const TAILLES = [0.9, 1, 1.15, 1.3];

// Articles marqués « Ça m'a aidé » sur cet appareil (un vote par article et par appareil).
const utilesLocaux = creerMagasin('dhiki_utiles', []);

// Indique si la description reprend simplement le début du texte (pour ne pas l'afficher deux fois).
function debutDuTexte(article) {
  if (!article.description || !article.corpsHtml) return false;
  const texte = new DOMParser().parseFromString(article.corpsHtml, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
  return texte.startsWith(article.description.replace(/…$/, '').replace(/\s+/g, ' ').trim());
}

// Compte une lecture une seule fois par session et par article.
function compterLecture(slug) {
  try {
    const lus = JSON.parse(sessionStorage.getItem('dhiki_lus') || '[]');
    if (lus.includes(slug)) return;
    sessionStorage.setItem('dhiki_lus', JSON.stringify([...lus, slug]));
  } catch {
    return;
  }
  api(`/articles/${encodeURIComponent(slug)}/lu`, { method: 'POST' }).catch(() => {});
}

// Page d'un article : repart de zéro quand on passe d'un article à l'autre.
export default function Article() {
  const { slug } = useParams();
  return <PageArticle key={slug} slug={slug} />;
}

// Lecteur d'article : en-tête aux couleurs du thème, outils de lecture, corps, puis la suite.
function PageArticle({ slug }) {
  const { data: article, error, loading, reload } = useApi(`/articles/${encodeURIComponent(slug)}`);
  const corps = useRef(null);

  useEffect(() => {
    if (article) compterLecture(article.slug);
  }, [article]);

  if (loading && !article) {
    return (
      <div className="conteneur py-16">
        <div className="mx-auto max-w-[720px]">
          <div className="squelette mb-6 h-14 w-4/5" />
          <Chargement lignes={6} />
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="conteneur py-16">
        <EtatErreur error={error} onRetry={reload} />
      </div>
    );
  }
  if (!article) return null;

  const t = themeDe(article.rubrique?.slug);
  const descriptionVisible = article.description && !debutDuTexte(article);

  return (
    <>
      <BarreProgression cible={corps} />
      <article>
        <header style={{ background: t.teinte, color: t.encre }}>
          <div className="conteneur grid items-end gap-6 pt-6 pb-10 sm:pt-8 sm:pb-14 md:grid-cols-[1fr_auto]">
            <div className="max-w-[820px]">
              <Link to={`/rubriques/${article.rubrique.slug}`} className="inline-flex min-h-11 items-center gap-2 font-semibold opacity-75 transition-opacity hover:opacity-100">
                <ArrowLeft size={18} aria-hidden="true" />
                {article.rubrique.nom}
              </Link>
              <h1 className="mt-4 text-[clamp(2.2rem,5.2vw,3.8rem)] leading-[1.04] font-semibold tracking-[-0.022em]" style={{ color: t.encre }}>
                {article.titre}
              </h1>
              {descriptionVisible && <p className="mt-5 max-w-[56ch] text-[clamp(1.1rem,1.8vw,1.3rem)] leading-relaxed opacity-85">{article.description}</p>}
              <p className="mt-6 flex items-center gap-2 text-[0.95rem] font-semibold opacity-75">
                <Clock size={16} aria-hidden="true" />
                {article.dureeLectureMin ? `${article.dureeLectureMin} min de lecture` : 'Lecture courte'}
              </p>
            </div>
            <Embleme slug={article.rubrique.slug} className="hidden w-44 md:block lg:w-52" />
          </div>
          <Tissage colonnes={56} rangees={1} taille={12} seed={article.slug.length * 5} palette={[t.accent, t.encre, 'var(--gold)', t.clair]} className="block h-3 w-full" />
        </header>

        <Lecture article={article} corps={corps} descriptionVisible={descriptionVisible} />
      </article>

      <Utile article={article} />
      <LaSuite article={article} />
    </>
  );
}

// Fine barre dorée sous l'en-tête : avance avec la lecture du corps de l'article.
function BarreProgression({ cible }) {
  const barre = useRef(null);
  useEffect(() => {
    let image = 0;
    // Calcule la part du corps déjà parcourue et l'applique à la barre.
    const maj = () => {
      image = 0;
      const el = cible.current;
      if (!el || !barre.current) return;
      const zone = el.getBoundingClientRect();
      const parcours = zone.height - window.innerHeight * 0.6;
      const ratio = parcours > 0 ? Math.min(1, Math.max(0, (window.innerHeight * 0.4 - zone.top) / parcours)) : 1;
      barre.current.style.transform = `scaleX(${ratio})`;
    };
    const surDefilement = () => {
      if (!image) image = requestAnimationFrame(maj);
    };
    maj();
    window.addEventListener('scroll', surDefilement, { passive: true });
    window.addEventListener('resize', surDefilement);
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener('scroll', surDefilement);
      window.removeEventListener('resize', surDefilement);
    };
  }, [cible]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-(--hauteur-entete) z-[95] h-[3px]" aria-hidden="true">
      <div ref={barre} className="h-full origin-left bg-gold" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}

// Corps de l'article avec la barre d'outils : signature, écoute, taille du texte, favori.
function Lecture({ article, corps, descriptionVisible }) {
  const { tailleTexte = 1 } = preferencesLocales.utiliser();
  const intro = useMemo(() => [article.titre, descriptionVisible ? article.description : null], [article, descriptionVisible]);
  const voix = useLectureVocale(corps, intro);
  const rang = Math.max(0, TAILLES.indexOf(tailleTexte));

  // Change la taille du texte (mémorisée sur l'appareil).
  function changerTaille(pas) {
    const suivant = TAILLES[Math.min(TAILLES.length - 1, Math.max(0, rang + pas))];
    preferencesLocales.modifier((p) => ({ ...p, tailleTexte: suivant }));
  }

  return (
    <div className="conteneur">
      <div className="mx-auto max-w-[720px]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-6">
          <Auteur auteur={article.auteur} />
          <div className="flex flex-wrap items-center gap-2">
            {voix.disponible && voix.etat === 'arret' && (
              <button type="button" className="btn btn-contour btn-sm" onClick={voix.lire}>
                <Headphones size={17} aria-hidden="true" />
                Écouter l’article
              </button>
            )}
            <div className="flex items-center rounded-full border border-line bg-surface" role="group" aria-label="Taille du texte">
              <button type="button" className="inline-flex size-10 items-center justify-center rounded-full font-display text-[0.9rem] font-bold disabled:opacity-35" onClick={() => changerTaille(-1)} disabled={rang === 0} aria-label="Réduire la taille du texte">
                A−
              </button>
              <span className="h-5 w-px bg-line" aria-hidden="true" />
              <button type="button" className="inline-flex size-10 items-center justify-center rounded-full font-display text-[1.15rem] font-bold disabled:opacity-35" onClick={() => changerTaille(1)} disabled={rang === TAILLES.length - 1} aria-label="Agrandir le texte">
                A+
              </button>
            </div>
            <BoutonFavori type="article" slug={article.slug} titre={article.titre} />
          </div>
        </div>

        <div
          ref={corps}
          className="texte-long mx-auto py-10 sm:py-12 [&_[data-lecture]]:rounded-md [&_[data-lecture]]:bg-gold-tint [&_[data-lecture]]:shadow-[0_0_0_8px_var(--gold-tint)] [&>*]:transition-[background-color,box-shadow] [&>*]:duration-300"
          style={{ fontSize: `${1.125 * TAILLES[rang]}rem` }}
          dangerouslySetInnerHTML={{ __html: article.corpsHtml }}
        />
      </div>
      {voix.etat !== 'arret' && <LecteurFlottant voix={voix} />}
    </div>
  );
}

// Petit lecteur flottant pendant l'écoute : pause, reprise, arrêt.
function LecteurFlottant({ voix }) {
  const enLecture = voix.etat === 'lecture';
  return (
    <div className="fixed inset-x-0 bottom-24 z-[120] flex justify-center px-4 sm:bottom-6" role="region" aria-label="Lecture à voix haute">
      <div className="flex items-center gap-1 rounded-full bg-ink py-1.5 pr-1.5 pl-5 text-paper shadow-lift animate-lever">
        <span className="mr-2 flex items-center gap-2 text-[0.95rem] font-semibold" aria-live="polite">
          <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`w-[3px] origin-bottom rounded-full bg-gold ${enLecture ? 'animate-respire' : ''}`} style={{ height: `${10 + i * 3}px`, animationDuration: `${0.9 + i * 0.25}s` }} />
            ))}
          </span>
          {enLecture ? 'Lecture en cours' : 'En pause'}
        </span>
        <button type="button" onClick={enLecture ? voix.pause : voix.reprendre} className="inline-flex size-11 items-center justify-center rounded-full bg-gold text-[#161a2e] transition-transform active:scale-95" aria-label={enLecture ? 'Mettre en pause' : 'Reprendre la lecture'}>
          {enLecture ? <Pause size={19} aria-hidden="true" /> : <Play size={19} aria-hidden="true" />}
        </button>
        <button type="button" onClick={voix.arreter} className="inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-paper/15" aria-label="Arrêter la lecture">
          <Square size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// « Ça m'a aidé » : un vote par article et par appareil, retenu localement.
function Utile({ article }) {
  const votes = utilesLocaux.utiliser();
  const dejaVote = votes.includes(article.slug);
  const [nombre, setNombre] = useState(article.nbUtiles ?? null);
  const [envoi, setEnvoi] = useState(false);

  // Enregistre le vote auprès de l'API puis sur l'appareil.
  async function voter() {
    if (dejaVote || envoi) return;
    setEnvoi(true);
    utilesLocaux.modifier((liste) => [...liste.filter((s) => s !== article.slug), article.slug].slice(-300));
    try {
      const compteurs = await api(`/articles/${encodeURIComponent(article.slug)}/utile`, { method: 'POST' });
      setNombre(compteurs?.nbUtiles ?? null);
    } catch {
      /* le vote reste noté sur l'appareil, même si le compteur n'a pas pu être mis à jour */
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <section className="conteneur" aria-label="Ton avis sur cette lecture">
      <div className="mx-auto flex max-w-[720px] flex-col items-start gap-4 rounded-(--radius-panel) bg-surface-2 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div aria-live="polite">
          {dejaVote ? (
            <>
              <p className="font-display text-[1.3rem] font-semibold">Merci, c’est noté.</p>
              <p className="mt-1 text-ink-soft">{nombre > 1 ? `Cette lecture a aidé ${nombre} personnes. Tu n’es pas seul·e.` : 'Ton retour aide l’équipe à savoir ce qui compte pour toi.'}</p>
            </>
          ) : (
            <>
              <p className="font-display text-[1.3rem] font-semibold">Cette lecture t’a aidé·e&nbsp;?</p>
              <p className="mt-1 text-ink-soft">Un clic, anonyme. Ça nous aide à écrire les prochaines.</p>
            </>
          )}
        </div>
        <button type="button" className={`btn shrink-0 ${dejaVote ? 'btn-contour' : 'btn-indigo'}`} onClick={voter} disabled={envoi} aria-pressed={dejaVote}>
          <HeartHandshake size={18} aria-hidden="true" className={dejaVote ? 'text-palm' : ''} />
          {dejaVote ? 'Ça m’a aidé' : 'Oui, ça m’a aidé'}
        </button>
      </div>
    </section>
  );
}

// La suite : passer à la pratique, puis lire autre chose dans le même thème.
function LaSuite({ article }) {
  const { data: rubrique, error, loading, reload } = useApi(`/rubriques/${encodeURIComponent(article.rubrique.slug)}`);
  const autres = (rubrique?.articles ?? []).filter((a) => a.slug !== article.slug).slice(0, 3);
  const exercices = (rubrique?.exercices ?? []).slice(0, 3).map((e) => ({ ...e, rubrique: article.rubrique }));

  return (
    <div className="conteneur grid gap-16 pt-16 sm:gap-20 sm:pt-24">
      {loading && !rubrique && <Chargement lignes={4} />}
      {error && <EtatErreur error={error} onRetry={reload} />}

      {exercices.length > 0 && (
        <section aria-labelledby="pratique-titre">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="pratique-titre" className="text-[clamp(1.7rem,3vw,2.3rem)] font-semibold">
                Passer à la pratique
              </h2>
              <p className="mt-1 text-ink-soft">Lire aide à comprendre. Essayer aide à se sentir mieux.</p>
            </div>
            <Link to={`/rubriques/${article.rubrique.slug}?onglet=exercices`} className="lien inline-flex min-h-11 items-center gap-1.5">
              Tous les outils du thème
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exercices.map((e) => (
              <li key={e.slug}>
                <CarteOutil exercice={e} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {autres.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-12 lg:gap-12" aria-labelledby="ensuite-titre">
          <div className="lg:col-span-4">
            <h2 id="ensuite-titre" className="text-[clamp(1.7rem,3vw,2.3rem)] font-semibold">
              À lire ensuite
            </h2>
            <p className="mt-2 text-ink-soft">Dans « {article.rubrique.nom} », pour continuer sur ta lancée.</p>
          </div>
          <ul className="border-b border-line lg:col-span-8">
            {autres.map((a) => (
              <li key={a.slug}>
                <LigneArticle article={a} rubrique={article.rubrique} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {rubrique && (
        <section className="grid gap-6 rounded-(--radius-panel) bg-indigo-tint p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center md:gap-10" aria-label="Besoin d’en parler">
          <p className="max-w-[38ch] font-display text-[clamp(1.35rem,2.3vw,1.65rem)] leading-snug font-semibold text-ink">
            Une question après cette lecture&nbsp;? Un·e professionnel·le te répond, sans ton nom.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/questions" className="btn btn-indigo">
              Poser ma question
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/explorer" className="lien inline-flex min-h-11 items-center">
              Explorer d’autres thèmes
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
