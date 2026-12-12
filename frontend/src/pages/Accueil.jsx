import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Apparait, Chargement, dureeDe, EnteteSection, LienSuite, LigneOutil, MosaiqueThemes, Temoignage } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import MeteoDuJour from './accueil/MeteoDuJour.jsx';
import MytheRealite from './accueil/MytheRealite.jsx';
import Ouverture from './accueil/Ouverture.jsx';

// Page d'accueil : le ciel de Lomé, puis une chose à la fois (ta météo, les thèmes, les outils, la question).
export default function Accueil() {
  return (
    <>
      <Ouverture />
      <MeteoDuJour />
      <Themes />
      <OutilsExpress />
      <MytheRealite />
      <Voix />
      <QuestionsPro />
    </>
  );
}

// Le pagne des thèmes (le même que sur Explorer).
function Themes() {
  const { data: rubriques, error } = useApi('/rubriques');
  if (error) return null;
  return (
    <section className="conteneur section-suite" aria-labelledby="themes-titre">
      <EnteteSection id="themes-titre" titre="Ce qui te traverse a un nom." lien={{ to: '/explorer', libelle: 'Tout explorer' }} />
      <Apparait>
        <MosaiqueThemes rubriques={rubriques} />
      </Apparait>
    </section>
  );
}

// Les cinq outils les plus courts, en lignes : ce qu'on va faire, et combien de temps ça prend.
function OutilsExpress() {
  const { data: exercices, error } = useApi('/exercices');
  if (error) return null;
  const courts = (exercices ?? [])
    .filter((e) => e.rubrique)
    .sort((a, b) => parseInt(dureeDe(a), 10) - parseInt(dureeDe(b), 10))
    .slice(0, 5);
  return (
    <section className="conteneur section-suite grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.7fr]" aria-labelledby="outils-titre">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:sticky lg:top-28 lg:block lg:self-start">
        <h2 id="outils-titre" className="titre-section lg:max-w-[11ch]">
          Des outils pour tout de suite.
        </h2>
        <LienSuite to="/outils" className="lg:mt-5">
          Tous les outils
        </LienSuite>
      </div>
      {!exercices ? (
        <Chargement />
      ) : (
        <Apparait as="ul" className="border-b border-line">
          {courts.map((e) => (
            <li key={e.slug}>
              <LigneOutil exercice={e} />
            </li>
          ))}
        </Apparait>
      )}
    </section>
  );
}

// Témoignages : trois phrases, séparées par un fil.
function Voix() {
  const { data: temoignages, error } = useApi('/temoignages?limit=6');
  if (error || (temoignages && temoignages.length === 0)) return null;
  return (
    <section className="conteneur section" aria-labelledby="voix-titre">
      <EnteteSection id="voix-titre" titre="Ils et elles en parlent." />
      {!temoignages ? (
        <Chargement />
      ) : (
        <div className="grid border-t border-line lg:grid-cols-3">
          {temoignages.slice(0, 3).map((tm, i) => (
            <Apparait key={i} retard={i * 110} className={`py-7 lg:py-9 ${i > 0 ? 'border-t border-line lg:border-t-0 lg:border-l lg:pl-9' : ''} ${i < 2 ? 'lg:pr-9' : ''}`}>
              <Temoignage temoignage={tm} />
            </Apparait>
          ))}
        </div>
      )}
    </section>
  );
}

const ETAPES = [
  { titre: 'Tu écris avec tes mots.', texte: 'Le ou la pro ne voit pas ton nom.' },
  { titre: 'Un·e psychologue te répond.', texte: 'En général sous 48 h.' },
  { titre: 'Tu lis la réponse.', texte: 'Dans Mon espace, ou ici si ta question est publique.' },
];

// « Une question que tu n'oses poser à personne ? » : le parcours, et un échange tel qu'il se passe vraiment.
function QuestionsPro() {
  const { data: questions } = useApi('/questions/publiques?parPage=6');
  const exemple = (questions ?? []).find((q) => q.statut === 'repondue' && q.reponse);
  return (
    <section className="conteneur" aria-labelledby="questions-titre">
      <Apparait className="grid gap-y-9 border-t border-line pt-[clamp(2.5rem,5vw,4rem)] lg:grid-cols-2">
        <div className="lg:pr-14">
          <h2 id="questions-titre" className="titre-section max-w-[17ch]">
            Une question que tu n’oses poser à personne&nbsp;?
          </h2>
          <ol className="mt-7 grid gap-3">
            {ETAPES.map(({ titre, texte }, i) => (
              <li key={titre} className="grid grid-cols-[1.75rem_1fr] items-baseline">
                <span className="font-display text-[1.25rem] leading-none text-ink-faint" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <strong className="font-semibold">{titre}</strong> <span className="text-ink-soft">{texte}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link to="/questions" className="btn btn-indigo mt-8">
            Poser ma question
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        {/* Un échange : la question, puis la réponse */}
        <div className="hidden content-center gap-6 border-line sm:grid lg:border-l lg:pl-14" aria-label={exemple ? 'Une question réelle et sa réponse' : 'Exemple de question et de réponse'}>
          <div>
            <p className="text-[0.9rem] text-ink-faint">Question anonyme{exemple?.rubrique ? `, ${exemple.rubrique.nom}` : ''}</p>
            <p className="mt-2 line-clamp-3 font-quote text-[clamp(1.35rem,2vw,1.7rem)] leading-[1.3] text-ink italic">
              {exemple ? exemple.contenu : 'Est-ce que c’est normal de pleurer sans raison avant les examens ?'}
            </p>
          </div>
          <div className="border-l-2 border-palm pl-5">
            <p className="text-[0.9rem] font-semibold text-palm">Réponse d’un·e psychologue Dhiki</p>
            <p className="mt-1.5 line-clamp-4 text-ink-soft">
              {exemple
                ? exemple.reponse
                : 'Oui, c’est fréquent. Le stress s’accumule et les larmes sont une façon pour le corps de relâcher la pression. Ce que tu peux essayer…'}
            </p>
          </div>
          {!exemple && <p className="text-[0.85rem] text-ink-faint">Exemple de réponse.</p>}
        </div>
      </Apparait>
    </section>
  );
}
