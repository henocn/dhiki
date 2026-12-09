import { ArrowLeft, ArrowRight, ChevronDown, HeartHandshake, Wind } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import TemoignageForm from '../components/contenus/TemoignageForm.jsx';
import Embleme from '../components/illustrations/Emblemes.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { useUrgence } from '../components/urgence/UrgenceContext.jsx';
import { CarteOutil, dureeDe, EtatErreur, EtatVide, FilKente, LigneArticle, NoteEpinglee } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
import { lienOutil, RESPIRER_CALME } from '../lib/outils.js';

// Thèmes qui demandent une note d'avertissement avant le contenu.
const NOTES_SENSIBLES = {
  deuil: {
    resume: 'Avant de lire : ce thème parle de la mort et du manque.',
    texte: 'Certaines lectures peuvent réveiller des souvenirs douloureux, même longtemps après. C’est normal. Tu peux t’arrêter à tout moment, revenir plus tard, ou lire avec quelqu’un à côté de toi.',
  },
};

const SECTIONS = [
  { id: 'comprendre', libelle: 'Comprendre' },
  { id: 'exercices', libelle: 'S’exercer' },
  { id: 'temoignages', libelle: 'Témoignages' },
];

// Pluriel simple : « 1 lecture », « 3 lectures ».
function compte(n, mot) {
  return `${n} ${mot}${n > 1 ? 's' : ''}`;
}

// Page d'un thème : repart de zéro quand on passe d'un thème à l'autre.
export default function Rubrique() {
  const { slug } = useParams();
  return <PageRubrique key={slug} slug={slug} />;
}

// Contenu de la page : affiche immersive, chemin de départ, sections Comprendre / S'exercer / Témoignages.
function PageRubrique({ slug }) {
  const [params, setParams] = useSearchParams();
  const { data: rubrique, error, loading, reload } = useApi(`/rubriques/${encodeURIComponent(slug)}`);
  const t = themeDe(slug);
  const dejaPositionne = useRef(null);

  useEffect(() => {
    // Au premier affichage d'un thème, ouvre directement la section demandée dans l'URL (?onglet=exercices).
    const onglet = params.get('onglet');
    if (!rubrique || !onglet || dejaPositionne.current === rubrique.slug) return undefined;
    const id = setTimeout(() => {
      dejaPositionne.current = rubrique.slug;
      document.getElementById(onglet)?.scrollIntoView({ block: 'start' });
    }, 60);
    return () => clearTimeout(id);
  }, [rubrique, params]);

  if (error) {
    return (
      <div className="conteneur py-16">
        <EtatErreur error={error} onRetry={reload} />
      </div>
    );
  }

  const exercices = (rubrique?.exercices ?? []).map((e) => ({ ...e, rubrique: { slug: rubrique.slug, nom: rubrique.nom } }));
  const note = NOTES_SENSIBLES[slug];

  return (
    <>
      <Affiche rubrique={rubrique} slug={slug} t={t} loading={loading} />
      {rubrique && (
        <>
          {note && <NoteSensible note={note} />}
          <PourCommencer article={rubrique.articles[0]} exercice={exercices[0]} />
          <NavSections rubrique={rubrique} onChoisir={(id) => setParams(id === 'comprendre' ? {} : { onglet: id }, { replace: true, preventScrollReset: true })} />
          <Comprendre rubrique={rubrique} />
          <Exercer exercices={exercices} />
          <Temoignages rubrique={rubrique} t={t} />
          <EnParler slug={slug} />
        </>
      )}
    </>
  );
}

// Affiche du thème : couleurs propres au thème, grand emblème, présentation.
function Affiche({ rubrique, slug, t, loading }) {
  return (
    <section className="relative overflow-hidden" style={{ background: t.teinte, color: t.encre }} aria-labelledby="theme-titre">
      <div className="conteneur relative grid items-center gap-6 pt-6 pb-12 sm:pt-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12 lg:pb-16">
        <div className="order-2 lg:order-1">
          <Link to="/explorer" className="inline-flex min-h-11 items-center gap-2 font-semibold opacity-75 transition-opacity hover:opacity-100">
            <ArrowLeft size={18} aria-hidden="true" />
            Tous les thèmes
          </Link>
          {loading && !rubrique ? (
            <div className="mt-6 grid gap-4" role="status" aria-label="Chargement">
              <div className="h-16 w-3/4 rounded-2xl bg-current opacity-10" />
              <div className="h-6 w-2/3 rounded-xl bg-current opacity-10" />
              <div className="h-6 w-1/2 rounded-xl bg-current opacity-10" />
            </div>
          ) : (
            rubrique && (
              <>
                <h1 id="theme-titre" className="mt-5 text-[clamp(2.8rem,7vw,5.2rem)] leading-[0.98] font-semibold tracking-[-0.025em]" style={{ color: t.encre }}>
                  {rubrique.nom}
                </h1>
                {rubrique.accroche && <p className="mt-5 max-w-[30ch] font-quote text-[clamp(1.6rem,2.8vw,2.1rem)] leading-[1.2]">{rubrique.accroche}</p>}
                {rubrique.introduction && <p className="mt-4 max-w-[58ch] text-[1.08rem] leading-relaxed opacity-85">{rubrique.introduction}</p>}
                <p className="mt-6 text-[0.95rem] font-semibold opacity-80">
                  {[compte(rubrique.articles.length, 'lecture'), compte(rubrique.exercices.length, 'outil'), rubrique.temoignages.length ? compte(rubrique.temoignages.length, 'témoignage') : null]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </>
            )
          )}
        </div>
        <div className="order-1 flex justify-center lg:order-2 lg:justify-end">
          <Embleme slug={slug} className="w-[min(52vw,240px)] drop-shadow-[0_24px_40px_rgb(0_0_0/0.12)] sm:w-[280px] lg:w-[min(100%,420px)]" />
        </div>
      </div>
      <Tissage colonnes={56} rangees={1} taille={16} seed={slug.length * 7} palette={[t.accent, t.encre, 'var(--gold)', t.clair]} className="block h-4 w-full" />
    </section>
  );
}

// Note d'avertissement repliable, avant tout contenu difficile.
function NoteSensible({ note }) {
  const { ouvrirUrgence } = useUrgence();
  return (
    <div className="conteneur pt-8">
      <details className="group carte overflow-hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-4 font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
          <HeartHandshake size={20} className="shrink-0 text-indigo" aria-hidden="true" />
          <span className="grow">{note.resume}</span>
          <span className="text-[0.9rem] font-medium text-ink-soft group-open:hidden">Lire la note</span>
          <ChevronDown size={20} className="shrink-0 text-ink-soft transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="grid gap-4 border-t border-line px-5 py-5 sm:px-6">
          <p className="max-w-[65ch] text-ink-soft">{note.texte}</p>
          <div className="flex flex-wrap gap-3">
            <Link to={RESPIRER_CALME} className="btn btn-contour btn-sm">
              <Wind size={16} aria-hidden="true" />
              Respirer 2 minutes
            </Link>
            <button type="button" className="btn btn-discret btn-sm" onClick={ouvrirUrgence}>
              Parler à quelqu’un maintenant
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}

// « Par où commencer » : une lecture, puis un outil (vraie séquence en deux temps, numérotée en grand).
function PourCommencer({ article, exercice }) {
  if (!article && !exercice) return null;
  const etapes = [
    article && { to: `/articles/${article.slug}`, verbe: 'Lire', titre: article.titre, detail: article.dureeLectureMin ? `${article.dureeLectureMin} min` : 'Lecture courte' },
    exercice && { to: lienOutil(exercice.slug, exercice.choix), verbe: 'Essayer', titre: exercice.titre, detail: `${dureeDe(exercice)} min` },
  ].filter(Boolean);
  return (
    <section className="conteneur pt-14 sm:pt-20" aria-labelledby="commencer-titre">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="commencer-titre" className="text-[clamp(1.7rem,3vw,2.3rem)] font-semibold">
          Par où commencer&nbsp;?
        </h2>
        <p className="text-ink-soft">{etapes.length > 1 ? 'Deux petits pas, dans cet ordre. Une quinzaine de minutes en tout.' : 'Un premier pas, à ton rythme.'}</p>
      </div>
      <ol className={`mt-6 grid border-y border-line ${etapes.length > 1 ? 'md:grid-cols-2' : ''}`}>
        {etapes.map(({ to, verbe, titre, detail }, i) => (
          <li key={to} className={i > 0 ? 'border-t border-line md:border-t-0 md:border-l' : ''}>
            <Link to={to} className={`group grid grid-cols-[3.5rem_1fr_auto] items-center gap-5 py-7 ${i > 0 ? 'md:pl-10' : 'md:pr-10'}`}>
              <span className="font-quote text-[4.6rem] leading-[0.8] text-ink" aria-hidden="true">
                {i + 1}
              </span>
              <span className="grid gap-1">
                <span className="text-[0.92rem] font-semibold text-ink-soft">
                  {verbe} · {detail}
                </span>
                <span className="font-display text-[1.25rem] leading-snug font-semibold transition-colors group-hover:text-indigo sm:text-[1.35rem]">{titre}</span>
              </span>
              <ArrowRight size={20} className="text-ink-faint transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Barre de sections collante : des onglets texte, le fil kente sous la section en cours de lecture.
function NavSections({ rubrique, onChoisir }) {
  const [actif, setActif] = useState('comprendre');
  const liste = useRef(null);
  const nombres = { comprendre: rubrique.articles.length, exercices: rubrique.exercices.length, temoignages: rubrique.temoignages.length };

  useEffect(() => {
    // Met en évidence la section qui occupe le milieu de l'écran.
    const observateur = new IntersectionObserver(
      (entrees) => entrees.forEach((e) => e.isIntersecting && setActif(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observateur.observe(el);
    });
    return () => observateur.disconnect();
  }, []);

  useEffect(() => {
    // Sur petit écran, garde l'onglet actif visible dans la barre (défilement horizontal uniquement).
    const bouton = liste.current?.querySelector('[aria-current="true"]');
    if (bouton) liste.current.scrollTo({ left: bouton.parentElement.offsetLeft - 20, behavior: 'smooth' });
  }, [actif]);

  // Fait défiler jusqu'à la section et la garde dans l'URL.
  function aller(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    onChoisir(id);
  }

  return (
    <nav aria-label="Sections du thème" className="sticky top-(--hauteur-entete) z-[90] mt-14 border-y border-line bg-paper/90 backdrop-blur-xl sm:mt-20">
      <ul ref={liste} className="masquer-defilement conteneur flex gap-8 overflow-x-auto sm:gap-10">
        {SECTIONS.map(({ id, libelle }) => (
          <li key={id} className="shrink-0">
            <button
              type="button"
              onClick={() => aller(id)}
              aria-current={actif === id ? 'true' : undefined}
              className={`group relative flex min-h-14 cursor-pointer items-center gap-1.5 text-[1.02rem] font-medium whitespace-nowrap transition-colors ${actif === id ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
            >
              {libelle}
              <span className="text-[0.82rem] text-ink-faint">{nombres[id]}</span>
              <FilKente actif={actif === id} className="absolute inset-x-0 bottom-2.5" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Section « Comprendre » : les lectures du thème, en lignes éditoriales (durée en grand).
function Comprendre({ rubrique }) {
  return (
    <section id="comprendre" className="conteneur scroll-mt-12 pt-14 sm:pt-20" aria-labelledby="comprendre-titre">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <h2 id="comprendre-titre" className="titre-section">
            Comprendre
          </h2>
          <p className="mt-3 text-[1.08rem] text-ink-soft">Des lectures courtes, relues par des professionnel·les, pour mettre des mots sur ce qui se passe.</p>
        </div>
        <div className="lg:col-span-8">
          {rubrique.articles.length === 0 ? (
            <EtatVide titre="Les lectures de ce thème arrivent bientôt." texte="En attendant, les outils ci-dessous sont déjà là.">
              <a href="#exercices" className="btn btn-contour">
                Voir les outils
              </a>
            </EtatVide>
          ) : (
            <ul className="border-b border-line">
              {rubrique.articles.map((a) => (
                <li key={a.slug}>
                  <LigneArticle article={a} rubrique={rubrique} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

// Section « S'exercer » : les outils du thème, en tuiles.
function Exercer({ exercices }) {
  return (
    <section id="exercices" className="conteneur scroll-mt-12 pt-16 sm:pt-24" aria-labelledby="exercices-titre">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="exercices-titre" className="titre-section">
            S’exercer
          </h2>
          <p className="intro-section mt-3">Des exercices guidés, à faire maintenant, sans rien installer.</p>
        </div>
        <Link to="/outils" className="lien inline-flex min-h-11 items-center gap-1.5">
          Tous les outils
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-8">
        {exercices.length === 0 ? (
          <EtatVide titre="Pas encore d’outil pour ce thème." texte="D’autres outils peuvent t’aider dès maintenant.">
            <Link to="/outils" className="btn btn-indigo">
              Voir tous les outils
            </Link>
          </EtatVide>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {exercices.map((e) => (
              <li key={e.slug}>
                <CarteOutil exercice={e} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

// Papier neutre qui alterne avec celui du thème sur le mur des témoignages.
const PAPIER_NEUTRE = { fond: '#fffaf0', encre: '#161a2e' };

// Section « Témoignages » : des paroles de jeunes épinglées au mur, puis le formulaire pour partager la sienne.
function Temoignages({ rubrique, t }) {
  const liste = rubrique.temoignages;
  return (
    <section id="temoignages" className="conteneur scroll-mt-12 pt-16 sm:pt-24" aria-labelledby="temoignages-titre">
      <h2 id="temoignages-titre" className="titre-section">
        Ils et elles en parlent
      </h2>
      <p className="intro-section mt-3">Des mots de jeunes qui ont traversé la même chose. Chaque témoignage est relu avant d’être publié.</p>
      {liste.length > 0 ? (
        <div className="mt-12 grid items-start gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((tm, i) => {
            const papier = i % 2 ? PAPIER_NEUTRE : { fond: t.teinte, encre: t.encre };
            return (
              <NoteEpinglee key={i} fond={papier.fond} encre={papier.encre} rang={i}>
                <blockquote className="font-quote text-[clamp(1.4rem,2.2vw,1.7rem)] leading-[1.25]">« {tm.citation} »</blockquote>
                {tm.auteurLibelle && <figcaption className="mt-5 text-[0.92rem] font-semibold opacity-80">{tm.auteurLibelle}</figcaption>}
              </NoteEpinglee>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 max-w-[58ch] text-ink-soft">Personne n’a encore partagé son expérience ici. Ton témoignage pourrait être le premier, et aider quelqu’un qui se sent seul·e.</p>
      )}
      <div className="mt-12">
        <TemoignageForm rubriqueSlug={rubrique.slug} rubriqueNom={rubrique.nom} />
      </div>
    </section>
  );
}

// Exemples de questions par thème, pour montrer à quoi ressemble une vraie demande (étiquetés « exemple »).
const EXEMPLES_QUESTIONS = {
  anxiete: 'Mon cœur s’emballe avant chaque devoir, même quand j’ai révisé. C’est normal ?',
  sommeil: 'Je me réveille à 3 h du matin et je n’arrive plus à me rendormir. Que faire ?',
  confiance: 'Comment arrêter de me comparer aux autres tout le temps ?',
  relations: 'Mon meilleur ami m’ignore depuis une semaine. Est-ce que je dois lui en parler ?',
  deuil: 'Ma grand-mère est partie il y a un an et je pleure encore. Est-ce que c’est normal ?',
  emotions: 'Je m’énerve pour un rien avec mes petits frères. Comment me calmer ?',
  concentration: 'Je relis mes cours mais rien ne rentre. Comment faire ?',
  identite: 'Je ne me sens ni d’ici ni d’ailleurs. Est-ce que c’est grave ?',
};

// Fin de page : toujours une suite, vers une personne réelle, avec un exemple de question du thème.
function EnParler({ slug }) {
  const exemple = EXEMPLES_QUESTIONS[slug] ?? 'Est-ce que c’est normal de ressentir ça ?';
  return (
    <section className="conteneur pt-16 sm:pt-24" aria-labelledby="parler-titre">
      <div className="grid items-center gap-10 rounded-(--radius-panel) bg-indigo-tint p-7 sm:p-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 id="parler-titre" className="text-[clamp(1.8rem,3.2vw,2.4rem)] font-semibold">
            Besoin d’en parler&nbsp;?
          </h2>
          <p className="mt-3 max-w-[48ch] text-ink-soft">Pose ta question à un·e professionnel·le. Il ou elle ne voit pas ton nom, et te répond en général sous 48 h.</p>
          <Link to="/questions" className="btn btn-indigo mt-7">
            Poser ma question
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <figure className="-rotate-1 rounded-3xl bg-surface p-6 shadow-soft lg:col-span-5 lg:col-start-8">
          <figcaption className="text-[0.82rem] font-semibold text-ink-faint">Exemple de question anonyme</figcaption>
          <p className="mt-2 font-quote text-[1.45rem] leading-snug text-ink">« {exemple} »</p>
        </figure>
      </div>
    </section>
  );
}
