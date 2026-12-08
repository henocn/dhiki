import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import RechercheContenus from '../components/contenus/RechercheContenus.jsx';
import MotifOutil from '../components/illustrations/MotifOutil.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { CarteArticle, CarteTheme, Chargement, EnteteSection, EtatErreur, EtatVide, LigneArticle } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { BESOINS, THEMES, themeDe } from '../lib/themes.js';

// Mots proposés sous le champ de recherche (ils existent tous dans les contenus).
const SUGGESTIONS = ['examens', 'colère', 'réseaux', 'sommeil', 'deuil'];

// Largeurs des affiches sur grand écran (grille de 12) : un rythme irrégulier, comme un tissage.
const LARGEURS = ['lg:col-span-5', 'lg:col-span-4', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-4', 'lg:col-span-5', 'lg:col-span-6', 'lg:col-span-6'];

// Lisière tissée avec les teintes des huit thèmes.
const TEINTES = Object.values(THEMES).map((t) => t.teinte);

// Papier de la bande « passer à la pratique » : identique en mode jour et en mode nuit.
const PAPIER_PRATIQUE = { fond: '#cdebe4', encre: '#0d3a2f', accent: '#16735a' };

// Page « Explorer » : recherche, affiches des thèmes, lectures à la une, les plus lues, puis la pratique.
export default function Explorer() {
  return (
    <>
      <EnTete />
      <Themes />
      <ALaUne />
      <PlusLues />
      <PasserALaPratique />
    </>
  );
}

// En-tête éditorial : le titre sur toute la largeur, puis la promesse et la recherche, et la lisière des huit thèmes.
function EnTete() {
  return (
    <section aria-labelledby="explorer-titre">
      <div className="conteneur pt-12 pb-12 sm:pt-20 sm:pb-16">
        <h1 id="explorer-titre" className="max-w-[15ch] text-[clamp(2.6rem,6vw,4.6rem)] leading-[1.02] font-semibold tracking-[-0.025em]">
          Trouve les mots pour ce que tu vis.
        </h1>
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <p className="intro-section lg:col-span-5">
            Huit thèmes, des lectures courtes relues par des professionnel·les et des outils à essayer tout de suite. Commence par ce qui te parle : il n’y a pas d’ordre.
          </p>
          <div className="lg:col-span-7">
            <RechercheContenus suggestions={SUGGESTIONS} />
          </div>
        </div>
      </div>
      <Tissage colonnes={72} rangees={2} taille={18} seed={5} palette={TEINTES} className="block h-[38px] w-full" />
    </section>
  );
}

// Mosaïque d'affiches : un thème par carte, largeurs alternées.
function Themes() {
  const { data: rubriques, error, loading, reload } = useApi('/rubriques');
  return (
    <section className="conteneur py-16 sm:py-24" aria-labelledby="themes-titre">
      <EnteteSection id="themes-titre" titre="Choisis un thème." intro="Chaque thème réunit des lectures pour comprendre, des outils pour agir et des témoignages de jeunes qui sont passés par là." />
      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {LARGEURS.map((l, i) => (
            <div key={i} className={`squelette h-[260px] rounded-(--radius-panel) ${l}`} />
          ))}
        </div>
      )}
      {error && <EtatErreur error={error} onRetry={reload} />}
      {rubriques?.length === 0 && (
        <EtatVide titre="Les thèmes arrivent bientôt." texte="En attendant, les outils sont déjà là pour toi.">
          <Link to="/outils" className="btn btn-indigo">
            Voir les outils
          </Link>
        </EtatVide>
      )}
      {rubriques?.length > 0 && (
        <div className="grid auto-rows-[minmax(250px,auto)] gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {rubriques.map((r, i) => (
            <CarteTheme key={r.slug} rubrique={r} className={LARGEURS[i % LARGEURS.length]} />
          ))}
        </div>
      )}
    </section>
  );
}

// Lectures mises en avant par l'équipe (à défaut, les plus récentes) : une grande couverture, puis deux lignes.
function ALaUne() {
  const vedette = useApi('/articles?limit=3&tri=vedette');
  const secours = useApi(vedette.data?.length === 0 ? '/articles?limit=3&tri=recents' : null);
  const articles = vedette.data?.length ? vedette.data : secours.data;
  const chargement = vedette.loading || secours.loading;
  const erreur = vedette.error ?? secours.error;
  const [premier, ...suivants] = articles ?? [];
  return (
    <section className="conteneur pb-20 sm:pb-28" aria-labelledby="une-titre">
      <EnteteSection id="une-titre" titre="Lectures à la une." intro="Choisies par l’équipe. Cinq minutes ou moins, écrites simplement." />
      {chargement && !articles && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="squelette h-[380px] rounded-(--radius-panel) lg:col-span-7" />
          <Chargement lignes={5} className="lg:col-span-5" />
        </div>
      )}
      {erreur && <EtatErreur error={erreur} onRetry={vedette.error ? vedette.reload : secours.reload} />}
      {articles?.length === 0 && (
        <EtatVide titre="Pas encore de lecture à la une." texte="Les thèmes ci-dessus contiennent déjà de quoi lire.">
          <a href="#themes-titre" className="btn btn-contour">
            Revenir aux thèmes
          </a>
        </EtatVide>
      )}
      {premier && (
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <CarteArticle article={premier} grande className="min-h-[380px]" />
          </div>
          {suivants.length > 0 && (
            <ul className="border-b border-line lg:col-span-5 lg:self-center">
              {suivants.map((a) => (
                <li key={a.slug}>
                  <LigneArticle article={a} avecTheme />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

// Classement des lectures les plus lues (vraie séquence : les numéros ont un sens).
function PlusLues() {
  const { data: articles, error, loading, reload } = useApi('/articles?limit=5&tri=populaires');
  return (
    <section className="conteneur grid gap-8 pb-20 sm:pb-28 lg:grid-cols-12 lg:gap-12" aria-labelledby="lues-titre">
      <div className="lg:col-span-4">
        <h2 id="lues-titre" className="titre-section">
          Les plus lues.
        </h2>
        <p className="mt-3 text-[1.08rem] text-ink-soft">Ce que les autres jeunes ouvrent le plus en ce moment.</p>
      </div>
      <div className="lg:col-span-8">
        {loading && <Chargement lignes={5} />}
        {error && <EtatErreur error={error} onRetry={reload} />}
        {articles?.length === 0 && <p className="text-ink-soft">Le classement se construit avec les premières lectures. Reviens dans quelques jours.</p>}
        {articles?.length > 0 && (
          <ol className="border-b border-line">
            {articles.map((a, i) => {
              const t = themeDe(a.rubrique?.slug);
              return (
                <li key={a.slug}>
                  <Link to={`/articles/${a.slug}`} className="group grid grid-cols-[2.75rem_1fr] items-center gap-x-4 border-t border-line py-5 sm:grid-cols-[3.5rem_1fr_auto]">
                    <span className="font-quote text-[2.6rem] leading-none text-ink-faint transition-colors group-hover:text-indigo sm:text-[3.1rem]" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="grid gap-1">
                      <span className="font-display text-[1.2rem] leading-snug font-semibold transition-colors group-hover:text-indigo sm:text-[1.3rem]">{a.titre}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem] text-ink-soft">
                        {a.rubrique && (
                          <span className="inline-flex items-center gap-2">
                            <span className="size-3 rounded-[3px]" style={{ background: t.teinte, boxShadow: `inset 0 0 0 1.5px ${t.accent}` }} aria-hidden="true" />
                            {a.rubrique.nom}
                          </span>
                        )}
                        <span>{a.dureeLectureMin ? `${a.dureeLectureMin} min` : 'Lecture courte'}</span>
                      </span>
                    </span>
                    <ArrowRight size={20} className="hidden self-center text-ink-faint transition-transform group-hover:translate-x-1 sm:block" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

// Bande pleine largeur vers les outils, rangés par besoin : chaque besoin montre ce qu'on y fait.
function PasserALaPratique() {
  const { fond, encre, accent } = PAPIER_PRATIQUE;
  return (
    <section className="py-16 sm:py-24" style={{ background: fond, color: encre }} aria-labelledby="pratique-titre">
      <div className="conteneur grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 id="pratique-titre" className="titre-section" style={{ color: encre }}>
            Envie d’essayer plutôt que de lire&nbsp;?
          </h2>
          <p className="mt-4 max-w-[42ch] text-[1.1rem] opacity-80">Des exercices de deux à dix minutes, rangés selon ce dont tu as besoin, pas selon la technique.</p>
          <Link to="/faire-le-point" className="mt-8 inline-flex items-center gap-2 font-semibold underline decoration-current/30 decoration-2 underline-offset-[6px] hover:decoration-current">
            Pas sûr·e de ton besoin&nbsp;? Faire le point en 2 min
          </Link>
        </div>
        <ul className="border-b lg:col-span-7" style={{ borderColor: `${encre}26` }}>
          {BESOINS.map((b) => (
            <li key={b.id}>
              <Link
                to={`/outils?besoin=${b.id}`}
                className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 border-t py-4 sm:grid-cols-[6rem_1fr_auto] sm:gap-6"
                style={{ borderColor: `${encre}26` }}
              >
                <MotifOutil type={b.types[0]} couleur={encre} accent={accent} className="h-12 w-[4.5rem] sm:w-24" />
                <span>
                  <strong className="block font-display text-[1.25rem] font-semibold sm:text-[1.4rem]">{b.libelle}</strong>
                  <span className="text-[0.95rem] opacity-75">{b.phrase}</span>
                </span>
                <ArrowRight size={20} className="opacity-60 transition-transform group-hover:translate-x-1 group-hover:opacity-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
