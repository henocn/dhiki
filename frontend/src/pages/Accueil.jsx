import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Apparait, Chargement, dureeDe, EnteteSection, LienSuite, LigneOutil, MosaiqueThemes, Temoignage } from '../components/ui.jsx';
import MotifOutil from '../components/illustrations/MotifOutil.jsx';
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

// Les cinq outils les plus courts, en lignes. Sur ordinateur, l'outil survolé se montre en grand à gauche.
function OutilsExpress() {
  const { data: exercices, error } = useApi('/exercices');
  const [survol, setSurvol] = useState(null);
  if (error) return null;
  const courts = (exercices ?? [])
    .filter((e) => e.rubrique)
    .sort((a, b) => parseInt(dureeDe(a), 10) - parseInt(dureeDe(b), 10))
    .slice(0, 5);
  const montre = courts.find((e) => e.slug === survol) ?? courts[0];
  const t = themeDe(montre?.rubrique?.slug);
  return (
    <section className="conteneur section-suite grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.7fr]" aria-labelledby="outils-titre">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:block">
          <h2 id="outils-titre" className="titre-section lg:max-w-[11ch]">
            Des outils pour tout de suite.
          </h2>
          <LienSuite to="/outils" className="lg:mt-4">
            Tous les outils
          </LienSuite>
        </div>
        {montre && (
          <div className="mt-8 hidden aspect-[5/3] max-w-[340px] items-center justify-center rounded-(--radius-panel) transition-colors duration-500 nuit:brightness-[0.9] lg:flex" style={{ background: t.teinte }} aria-hidden="true">
            <MotifOutil key={montre.slug} type={montre.type} couleur={t.encre} accent={t.accent === t.encre ? '#f2b33d' : t.accent} className="h-32 w-52 animate-fondu" />
          </div>
        )}
      </div>
      {!exercices ? (
        <Chargement />
      ) : (
        <Apparait as="ul" className="border-b border-line" onMouseLeave={() => setSurvol(null)}>
          {courts.map((e) => (
            <li key={e.slug}>
              <LigneOutil exercice={e} onMouseEnter={() => setSurvol(e.slug)} onFocus={() => setSurvol(e.slug)} />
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
        <div className="grid items-start gap-x-7 gap-y-9 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {temoignages.slice(0, 3).map((tm, i) => (
            <Apparait key={i} retard={i * 110} className={i === 2 ? 'sm:max-lg:hidden' : ''}>
              <Temoignage temoignage={tm} rang={i} />
            </Apparait>
          ))}
        </div>
      )}
    </section>
  );
}

// « Une question que tu n'oses poser à personne ? » : une phrase, un bouton. Le détail est sur la page Questions.
function QuestionsPro() {
  return (
    <section className="conteneur" aria-labelledby="questions-titre">
      <Apparait className="grid items-center gap-x-14 gap-y-6 rounded-(--radius-panel) bg-indigo-tint px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-[1fr_auto] lg:px-12">
        <div>
          <h2 id="questions-titre" className="titre-section">
            Une question que tu n’oses poser à personne&nbsp;?
          </h2>
          <p className="mt-3 text-[1.0625rem] text-ink-soft">Un·e psychologue te répond, sans connaître ton nom.</p>
        </div>
        <Link to="/questions" className="btn btn-indigo justify-self-start">
          Poser ma question
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </Apparait>
    </section>
  );
}
