import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { CarteOutil, Chargement, EnteteSection, MosaiqueThemes, NoteEpinglee } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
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

// Mosaïque des thèmes (la même que sur Explorer).
function Themes() {
  const { data: rubriques, error } = useApi('/rubriques');
  if (error) return null;
  return (
    <section className="conteneur section-suite" aria-labelledby="themes-titre">
      <EnteteSection id="themes-titre" titre="Ce qui te traverse a un nom." lien={{ to: '/explorer', libelle: 'Tout explorer' }} />
      <MosaiqueThemes rubriques={rubriques} />
    </section>
  );
}

// Rail d'outils courts : chaque carte montre ce qu'on va faire et combien de temps ça prend.
function OutilsExpress() {
  const { data: exercices, error } = useApi('/exercices');
  if (error) return null;
  return (
    <section className="section-suite" aria-labelledby="outils-titre">
      <div className="conteneur">
        <EnteteSection id="outils-titre" titre="Des outils pour tout de suite." lien={{ to: '/outils', libelle: 'Tous les outils' }} />
      </div>
      {!exercices ? (
        <div className="conteneur">
          <Chargement />
        </div>
      ) : (
        <ul className="masquer-defilement flex snap-x snap-mandatory scroll-px-[max(1.25rem,calc((100%-1240px)/2+2rem))] gap-3 overflow-x-auto px-[max(1.25rem,calc((100%-1240px)/2+2rem))] pb-2 sm:gap-4">
          {exercices
            .filter((e) => e.rubrique)
            .map((e) => (
              <li key={e.slug} className="w-[42vw] max-w-[220px] shrink-0 snap-start">
                <CarteOutil exercice={e} />
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}

// Témoignages : trois mots épinglés au mur, chacun sur le papier de son thème.
function Voix() {
  const { data: temoignages, error } = useApi('/temoignages?limit=6');
  if (error || (temoignages && temoignages.length === 0)) return null;
  return (
    <section className="conteneur section" aria-labelledby="voix-titre">
      <EnteteSection id="voix-titre" titre="Ils et elles en parlent." />
      {!temoignages ? (
        <Chargement />
      ) : (
        <div className="grid items-start gap-x-7 gap-y-9 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {temoignages.slice(0, 3).map((tm, i) => {
            const t = themeDe(tm.rubrique?.slug);
            return (
              <NoteEpinglee key={i} fond={t.teinte} encre={t.encre} rang={i} className={i === 2 ? 'sm:max-lg:hidden' : ''}>
                <blockquote className="font-quote text-[clamp(1.35rem,2vw,1.6rem)] leading-[1.25]">« {tm.citation} »</blockquote>
                <figcaption className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] opacity-80">
                  <strong className="font-semibold">{tm.auteurLibelle}</strong>
                  {tm.rubrique && (
                    <Link to={`/rubriques/${tm.rubrique.slug}`} className="underline underline-offset-4">
                      {tm.rubrique.nom}
                    </Link>
                  )}
                </figcaption>
              </NoteEpinglee>
            );
          })}
        </div>
      )}
    </section>
  );
}

const ETAPES = [
  { titre: 'Tu écris avec tes mots', texte: 'Le ou la pro ne voit pas ton nom.' },
  { titre: 'Un·e psychologue te répond', texte: 'Des professionnel·les formé·es, en général sous 48 h.' },
  { titre: 'Tu lis la réponse', texte: 'Dans Mon espace, ou ici si ta question est publique.' },
];

// « Une question que tu n'oses poser à personne ? » : le parcours montré tel qu'il se passe vraiment.
function QuestionsPro() {
  const { data: questions } = useApi('/questions/publiques?parPage=6');
  const exemple = (questions ?? []).find((q) => q.statut === 'repondue' && q.reponse);
  return (
    <section className="conteneur" aria-labelledby="questions-titre">
      <div className="grid gap-8 overflow-hidden rounded-(--radius-panel) bg-indigo-tint p-6 sm:p-9 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14 lg:px-12 lg:py-11">
        <div>
          <h2 id="questions-titre" className="titre-section">
            Une question que tu n’oses poser à personne&nbsp;?
          </h2>
          <ol className="mt-6 grid gap-3.5">
            {ETAPES.map(({ titre, texte }, i) => (
              <li key={titre} className="grid grid-cols-[2.2rem_1fr] items-baseline">
                <span className="font-quote text-[2rem] leading-none text-indigo" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <strong className="font-semibold">{titre}</strong> <span className="text-[0.95rem] text-ink-soft">{texte}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link to="/questions" className="btn btn-indigo mt-7">
            Poser ma question
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        {/* Le parcours en vrai : la question, le code, la réponse */}
        <div className="relative hidden content-center gap-0 sm:grid" aria-label={exemple ? 'Une question réelle et sa réponse' : 'Exemple de parcours'}>
          <article className="relative z-10 -rotate-1 rounded-2xl bg-surface px-5 py-4 shadow-soft sm:mr-10">
            <p className="text-[0.82rem] font-semibold text-ink-faint">Question anonyme{exemple?.rubrique ? ` · ${exemple.rubrique.nom}` : ''}</p>
            <p className="mt-1 line-clamp-2 font-quote text-[1.2rem] leading-snug text-ink">
              {exemple ? exemple.contenu : 'Est-ce que c’est normal de pleurer sans raison avant les examens ?'}
            </p>
          </article>
          <div className="relative z-20 mx-6 -my-2 flex rotate-[0.6deg] items-center gap-3 rounded-2xl bg-indigo-deep px-5 py-3 text-white shadow-soft sm:mx-14">
            <span className="size-2.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
            <p className="text-[0.95rem] font-semibold">Réponse arrivée dans Mon espace</p>
          </div>
          <article className="relative z-10 rotate-[0.8deg] rounded-2xl bg-surface px-5 py-4 shadow-soft sm:ml-10">
            <p className="text-[0.82rem] font-semibold text-palm">Réponse d’un·e psychologue Dhiki</p>
            <p className="mt-1 line-clamp-3 text-[0.95rem] text-ink-soft">
              {exemple
                ? exemple.reponse
                : 'Oui, c’est fréquent. Le stress s’accumule et les larmes sont une façon pour le corps de relâcher la pression. Ce que tu peux essayer…'}
            </p>
          </article>
          {!exemple && <p className="mt-3 text-center text-[0.85rem] text-ink-faint">Exemple de réponse.</p>}
        </div>
      </div>
    </section>
  );
}
