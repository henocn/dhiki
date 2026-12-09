import { ArrowLeft, ArrowRight, Clock, Headphones, HeartHandshake, Pause, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useLectureVocale } from '../components/contenus/useLectureVocale.js';
import Embleme from '../components/illustrations/Emblemes.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { BoutonFavori, CarteOutil, Chargement, EtatErreur } from '../components/ui.jsx';
import { api, useApi } from '../lib/api.js';
import { creerMagasin } from '../lib/local.js';
import { themeDe } from '../lib/themes.js';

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

        <Lecture article={article} theme={t} corps={corps} descriptionVisible={descriptionVisible} />
      </article>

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

// Prépare le corps de l'article : ancres sur les intertitres (pour le sommaire) et phrases isolées
// mises en exergue (les citations du contenu arrivent parfois sans balise).
function preparerCorps(html) {
  const doc = new DOMParser().parseFromString(html ?? '', 'text/html');
  const sommaire = [];
  [...doc.body.childNodes].forEach((n) => {
    if (n.nodeType === 3 && n.textContent.trim()) {
      const exergue = doc.createElement('p');
      exergue.className = 'exergue';
      exergue.textContent = n.textContent.trim();
      n.replaceWith(exergue);
    } else if (n.nodeType === 1 && n.classList.contains('article-pullquote')) {
      n.className = 'exergue';
    }
  });
  doc.body.querySelectorAll('h2').forEach((h, i) => {
    h.id = `partie-${i + 1}`;
    sommaire.push({ id: h.id, titre: h.textContent.trim() });
  });
  return { html: doc.body.innerHTML, sommaire };
}

// Fait apparaître doucement chaque bloc du texte quand il arrive à l'écran. Tout bloc déjà
// dépassé est révélé aussi (saut via le sommaire, recherche dans la page…).
function useApparition(cible) {
  useEffect(() => {
    const el = cible.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let enAttente = [...el.children].filter((b) => b.getBoundingClientRect().top > window.innerHeight);
    enAttente.forEach((b) => b.classList.add('a-apparaitre'));
    let image = 0;
    const verifier = () => {
      image = 0;
      const limite = window.innerHeight * 0.92;
      enAttente = enAttente.filter((b) => {
        if (b.getBoundingClientRect().top > limite) return true;
        b.classList.add('apparu');
        return false;
      });
      if (!enAttente.length) window.removeEventListener('scroll', surDefilement);
    };
    const surDefilement = () => {
      if (!image) image = requestAnimationFrame(verifier);
    };
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener('scroll', surDefilement);
      el.querySelectorAll('.a-apparaitre').forEach((b) => b.classList.add('apparu'));
    };
  }, [cible]);
}

// Partie du texte en cours de lecture (pour le sommaire).
function usePartieActive(sommaire) {
  const [active, setActive] = useState(sommaire[0]?.id ?? null);
  useEffect(() => {
    if (!sommaire.length) return undefined;
    let image = 0;
    const maj = () => {
      image = 0;
      let courante = sommaire[0].id;
      for (const { id } of sommaire) {
        const h = document.getElementById(id);
        if (h && h.getBoundingClientRect().top < window.innerHeight * 0.35) courante = id;
      }
      setActive(courante);
    };
    const surDefilement = () => {
      if (!image) image = requestAnimationFrame(maj);
    };
    maj();
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener('scroll', surDefilement);
    };
  }, [sommaire]);
  return active;
}

// Corps de l'article : colonne de lecture, sommaire collant sur le côté (ordinateur).
function Lecture({ article, theme, corps, descriptionVisible }) {
  const intro = useMemo(() => [article.titre, descriptionVisible ? article.description : null], [article, descriptionVisible]);
  const voix = useLectureVocale(corps, intro);
  const { html, sommaire } = useMemo(() => preparerCorps(article.corpsHtml), [article.corpsHtml]);
  const active = usePartieActive(sommaire);
  useApparition(corps);

  return (
    <div className="relative">
      <div className="conteneur grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-16 xl:gap-24">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-end gap-4 border-b border-line py-6">
            <div className="flex flex-wrap items-center gap-2">
              {voix.disponible && voix.etat === 'arret' && (
                <button type="button" className="btn btn-contour btn-sm" onClick={voix.lire}>
                  <Headphones size={17} aria-hidden="true" />
                  Écouter l’article
                </button>
              )}
              <BoutonFavori type="article" slug={article.slug} titre={article.titre} />
            </div>
          </div>

          <div
            ref={corps}
            className="texte-long lecture-belle py-10 sm:py-14 [&_[data-lecture]]:rounded-md [&_[data-lecture]]:bg-gold-tint [&_[data-lecture]]:shadow-[0_0_0_8px_var(--gold-tint)]"
            style={{ '--accent': theme.accent, '--teinte': theme.teinte, '--encre-theme': theme.encre }}
            dangerouslySetInnerHTML={{ __html: html }}
          />

          <Utile article={article} />
        </div>

        {/* Sommaire : suit la lecture */}
        {sommaire.length > 1 && (
          <aside className="hidden lg:block" aria-label="Sommaire">
            <nav className="sticky top-[calc(var(--hauteur-entete)+2.5rem)] pt-8">
              <p className="mb-4 text-[0.8rem] font-semibold tracking-[0.12em] text-ink-faint uppercase">Dans cette lecture</p>
              <ol className="grid gap-1 border-l border-line">
                {sommaire.map((p, i) => (
                  <li key={p.id}>
                    <a
                      href={`#${p.id}`}
                      className={`-ml-px flex gap-3 border-l-2 py-2 pl-4 text-[0.95rem] leading-snug transition-colors ${active === p.id ? 'font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
                      style={active === p.id ? { borderColor: theme.accent } : undefined}
                      aria-current={active === p.id ? 'location' : undefined}
                    >
                      <span className="font-display tabular-nums opacity-60">{String(i + 1).padStart(2, '0')}</span>
                      {p.titre}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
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
    <section aria-label="Ton avis sur cette lecture" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-6">
      <p className="font-semibold" aria-live="polite">
        {dejaVote ? (nombre > 1 ? `Merci. Cette lecture a aidé ${nombre} personnes.` : 'Merci, c’est noté.') : 'Cette lecture t’a aidé·e ?'}
      </p>
      {!dejaVote && (
        <button type="button" className="btn btn-contour btn-sm" onClick={voter} disabled={envoi}>
          <HeartHandshake size={16} aria-hidden="true" />
          Oui
        </button>
      )}
    </section>
  );
}

// La suite : quelques exercices du thème.
function LaSuite({ article }) {
  const { data: rubrique, error, loading, reload } = useApi(`/rubriques/${encodeURIComponent(article.rubrique.slug)}`);
  const exercices = (rubrique?.exercices ?? []).slice(0, 3).map((e) => ({ ...e, rubrique: article.rubrique }));

  return (
    <div className="conteneur grid gap-16 pt-16 sm:gap-20 sm:pt-24">
      {loading && !rubrique && <Chargement lignes={4} />}
      {error && <EtatErreur error={error} onRetry={reload} />}

      {exercices.length > 0 && (
        <section aria-labelledby="pratique-titre">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
            <h2 id="pratique-titre" className="text-[clamp(1.3rem,2vw,1.6rem)] font-semibold">
              Quelques exercices
            </h2>
            <Link to="/outils" className="lien inline-flex min-h-11 items-center gap-1.5">
              Tous les outils
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {exercices.map((e) => (
              <li key={e.slug}>
                <CarteOutil exercice={e} petite />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
