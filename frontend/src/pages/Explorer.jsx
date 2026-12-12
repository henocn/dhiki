import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import RechercheContenus from '../components/contenus/RechercheContenus.jsx';
import { CarteArticle, Chargement, EnteteSection, EtatErreur, EtatVide, LienSuite, MosaiqueThemes } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
import { typo } from '../lib/utils.js';

// Mots proposés sous le champ de recherche (ils existent tous dans les contenus).
const SUGGESTIONS = ['examens', 'colère', 'réseaux', 'sommeil', 'deuil'];

// Page « Explorer » : chercher, choisir un thème, ou piocher dans les lectures.
export default function Explorer() {
  return (
    <>
      <EnTete />
      <Themes />
      <Lectures />
    </>
  );
}

// En-tête : le titre, et la recherche juste dessous.
function EnTete() {
  return (
    <section className="conteneur pt-10 pb-10 sm:pt-16 sm:pb-14" aria-labelledby="explorer-titre">
      <h1 id="explorer-titre" className="titre-page max-w-[16ch]">
        Trouve les mots pour ce que tu vis.
      </h1>
      <RechercheContenus suggestions={SUGGESTIONS} className="mt-7 max-w-[640px]" />
    </section>
  );
}

// Les huit thèmes, en mosaïque.
function Themes() {
  const { data: rubriques, error, reload } = useApi('/rubriques');
  return (
    <section className="conteneur section-suite" aria-labelledby="themes-titre">
      <h2 id="themes-titre" className="sr-only">
        Les thèmes
      </h2>
      {error && <EtatErreur error={error} onRetry={reload} />}
      {rubriques?.length === 0 && (
        <EtatVide titre="Les thèmes arrivent bientôt." texte="En attendant, les outils sont déjà là pour toi.">
          <Link to="/outils" className="btn btn-indigo">
            Voir les outils
          </Link>
        </EtatVide>
      )}
      {!error && rubriques?.length !== 0 && <MosaiqueThemes rubriques={rubriques} />}
    </section>
  );
}

// Couleur du petit carré qui marque un thème dans une liste.
function pastille(slug) {
  const t = themeDe(slug);
  return t.accent === t.encre ? t.teinte : t.accent;
}

// Lectures : la lecture choisie par l'équipe en couverture, puis le classement des plus lues.
function Lectures() {
  const vedette = useApi('/articles?limit=1&tri=vedette');
  const populaires = useApi('/articles?limit=6&tri=populaires');
  const couverture = vedette.data?.[0] ?? populaires.data?.[0];
  const liste = (populaires.data ?? []).filter((a) => a.slug !== couverture?.slug).slice(0, 5);
  const chargement = populaires.loading || vedette.loading;
  const erreur = populaires.error;

  return (
    <section className="conteneur" aria-labelledby="lectures-titre">
      <EnteteSection id="lectures-titre" titre="Les plus lues." />
      {chargement && !couverture && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="squelette h-[320px] rounded-(--radius-panel) lg:col-span-5" />
          <Chargement lignes={5} className="lg:col-span-7" />
        </div>
      )}
      {erreur && <EtatErreur error={erreur} onRetry={populaires.reload} />}
      {!chargement && !erreur && !couverture && <p className="text-ink-soft">Les premières lectures arrivent bientôt.</p>}
      {couverture && (
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <CarteArticle article={couverture} grande className="min-h-[250px] lg:min-h-full" />
          </div>
          <ol className="border-b border-line lg:col-span-7 lg:self-start">
            {liste.map((a, i) => (
              <li key={a.slug}>
                <Link to={`/articles/${a.slug}`} className="ligne group grid grid-cols-[2.25rem_1fr] items-center gap-x-4 border-t border-line py-4 sm:grid-cols-[3rem_1fr_auto] sm:py-[1.15rem]">
                  <span className="font-display text-[2.1rem] leading-none text-ink-faint transition-colors group-hover:text-ink sm:text-[2.5rem]" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="grid gap-1">
                    <span className="font-display text-[1.2rem] leading-[1.2] tracking-[-0.01em] sm:text-[1.35rem]">{typo(a.titre)}</span>
                    <span className="flex items-center gap-2 text-[0.9rem] text-ink-faint">
                      <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: pastille(a.rubrique?.slug) }} aria-hidden="true" />
                      {a.rubrique?.nom}
                      {a.dureeLectureMin ? `, ${a.dureeLectureMin} min` : ''}
                    </span>
                  </span>
                  <ArrowRight size={19} className="hidden self-center text-ink-faint transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-ink sm:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-soft">
        Envie d’essayer plutôt que de lire&nbsp;?
        <LienSuite to="/outils">Voir les outils</LienSuite>
      </p>
    </section>
  );
}
