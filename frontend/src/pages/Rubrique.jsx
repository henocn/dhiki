import { ArrowLeft, ChevronDown, HeartHandshake, Wind } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import TemoignageForm from '../components/contenus/TemoignageForm.jsx';
import Embleme from '../components/illustrations/Emblemes.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { useUrgence } from '../components/urgence/UrgenceContext.jsx';
import { CarteOutil, EnteteSection, EtatErreur, EtatVide, LigneArticle, NoteEpinglee } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
import { RESPIRER_CALME } from '../lib/outils.js';

// Thèmes qui demandent une note d'avertissement avant le contenu.
const NOTES_SENSIBLES = {
  deuil: {
    resume: 'Avant de lire : ce thème parle de la mort et du manque.',
    texte: 'Certaines lectures peuvent réveiller des souvenirs douloureux, même longtemps après. C’est normal. Tu peux t’arrêter à tout moment, revenir plus tard, ou lire avec quelqu’un à côté de toi.',
  },
};

// Page d'un thème : repart de zéro quand on passe d'un thème à l'autre.
export default function Rubrique() {
  const { slug } = useParams();
  return <PageRubrique key={slug} slug={slug} />;
}

// Contenu de la page : affiche du thème, puis lectures, outils et témoignages, chacun une seule fois.
function PageRubrique({ slug }) {
  const [params] = useSearchParams();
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
          <Comprendre rubrique={rubrique} />
          <Exercer exercices={exercices} />
          <Temoignages rubrique={rubrique} t={t} />
        </>
      )}
    </>
  );
}

// Affiche du thème : couleurs propres au thème, grand emblème, présentation.
function Affiche({ rubrique, slug, t, loading }) {
  return (
    <section className="relative overflow-hidden" style={{ background: t.teinte, color: t.encre }} aria-labelledby="theme-titre">
      <div className="conteneur relative pt-3 pb-9 sm:pt-6 sm:pb-12 lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-12 lg:pb-14">
        <div>
          {/* Sur mobile, l'emblème reste petit, à côté du lien de retour : les lectures arrivent dès le premier écran. */}
          <div className="flex items-start justify-between gap-4">
            <Link to="/explorer" className="inline-flex min-h-11 items-center gap-2 font-semibold opacity-75 transition-opacity hover:opacity-100">
              <ArrowLeft size={18} aria-hidden="true" />
              Tous les thèmes
            </Link>
            <Embleme slug={slug} className="w-24 shrink-0 sm:w-32 lg:hidden" style={{ viewTransitionName: 'embleme-theme' }} />
          </div>
          {loading && !rubrique ? (
            <div className="mt-4 grid gap-4" role="status" aria-label="Chargement">
              <div className="h-14 w-3/4 rounded-2xl bg-current opacity-10" />
              <div className="h-6 w-2/3 rounded-xl bg-current opacity-10" />
            </div>
          ) : (
            rubrique && (
              <>
                <h1 id="theme-titre" className="titre-affiche mt-1 lg:mt-4" style={{ color: t.encre }}>
                  {rubrique.nom}
                </h1>
                {rubrique.accroche && <p className="mt-3 max-w-[32ch] font-quote text-[clamp(1.35rem,2.2vw,1.75rem)] leading-[1.2]">{rubrique.accroche}</p>}
                {rubrique.introduction && <p className="mt-3 hidden max-w-[58ch] leading-relaxed opacity-85 sm:block">{rubrique.introduction}</p>}
              </>
            )
          )}
        </div>
        <div className="hidden justify-end lg:flex">
          <Embleme slug={slug} className="w-[min(100%,300px)]" style={{ viewTransitionName: 'embleme-theme' }} />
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

// Section « Comprendre » : les lectures du thème, en lignes éditoriales (durée en grand).
function Comprendre({ rubrique }) {
  return (
    <section id="comprendre" className="conteneur scroll-mt-24 pt-10 sm:pt-16" aria-labelledby="comprendre-titre">
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <h2 id="comprendre-titre" className="titre-section">
            Comprendre
          </h2>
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
              {rubrique.articles.map((a, i) => (
                <li key={a.slug}>
                  <LigneArticle article={a} rubrique={rubrique} numero={i + 1} />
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
    <section id="exercices" className="conteneur section scroll-mt-24" aria-labelledby="exercices-titre">
      <EnteteSection id="exercices-titre" titre="S’exercer" lien={{ to: '/outils', libelle: 'Tous les outils' }} />
      <div>
        {exercices.length === 0 ? (
          <EtatVide titre="Pas encore d’outil pour ce thème." texte="D’autres outils peuvent t’aider dès maintenant.">
            <Link to="/outils" className="btn btn-indigo">
              Voir tous les outils
            </Link>
          </EtatVide>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {exercices.map((e) => (
              <li key={e.slug}>
                <CarteOutil exercice={e} petite />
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
    <section id="temoignages" className="conteneur scroll-mt-24" aria-labelledby="temoignages-titre">
      <h2 id="temoignages-titre" className="titre-section">
        Ils et elles en parlent
      </h2>
      {liste.length > 0 ? (
        <div className="mt-10 grid items-start gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((tm, i) => {
            const papier = i % 2 ? PAPIER_NEUTRE : { fond: t.teinte, encre: t.encre };
            return (
              <NoteEpinglee key={i} fond={papier.fond} encre={papier.encre} rang={i}>
                <blockquote className="font-quote text-[clamp(1.35rem,2vw,1.6rem)] leading-[1.25]">« {tm.citation} »</blockquote>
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
