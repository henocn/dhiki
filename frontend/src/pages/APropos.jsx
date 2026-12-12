import { ArrowRight, Mail } from 'lucide-react';
import { Link } from 'react-router';
import { EnTetePage } from '../components/contenus/PageTexte.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';
import { EDITEUR } from '../content/equipe.js';
import { THEMES } from '../lib/themes.js';

// Ce que l'on trouve sur Dhiki, chaque offre résumée par un vrai chiffre, sur le papier d'un thème.
const OFFRES = [
  { chiffre: '8', unite: 'thèmes', titre: 'Des lectures pour comprendre', texte: 'Des articles courts écrits pour nos réalités et relus par des professionnel·les.', to: '/explorer', papier: THEMES.relations, largeur: 'lg:col-span-7' },
  { chiffre: '2 à 10', unite: 'min', titre: 'Des outils pour agir', texte: 'Respiration, ancrage, journal, écriture : des exercices guidés, sans rien installer.', to: '/outils', papier: THEMES.anxiete, largeur: 'lg:col-span-5' },
  { chiffre: '48', unite: 'h', titre: 'Des pros qui répondent', texte: 'Pose ta question, publique ou confidentielle. Un·e professionnel·le te répond en général sous 48 h, sans ton nom.', to: '/questions', papier: THEMES.confiance, largeur: 'lg:col-span-5' },
  { chiffre: '117', unite: '· 118', titre: 'De l’aide quand ça presse', texte: 'Les numéros des secours, des gestes simples et des contacts vérifiés pour les moments de crise.', to: '/aide', papier: THEMES.emotions, largeur: 'lg:col-span-7' },
];

const VALEURS = [
  { titre: 'Gratuit', texte: 'Tout est gratuit, et le restera. Sans exception, sans version payante.' },
  { titre: 'Discret', texte: 'Tout se lit sans compte. Le compte sert seulement à garder tes affaires, et les pros ne voient jamais ton nom.' },
  { titre: 'Ancré', texte: 'Né à Lomé, pensé pour les réalités africaines. Conçu pour voyager, d’une ville à l’autre, d’un pays à l’autre.' },
  { titre: 'Bienveillant', texte: 'Sans jugement, sans leçon. Chacun·e avance à son rythme.' },
];

// Page « À propos » : mission, offre, valeurs et association porteuse.
export default function APropos() {
  return (
    <>
      <EnTetePage
        titre="Retisser le fil, à ton rythme."
        intro="Dhiki est né d’un constat simple : les jeunes qui se sentent écoutés et compris dans un espace sûr s’expriment plus librement et construisent un rapport à eux-mêmes plus sain."
        aside={
          <p className="border-l-2 border-gold pl-5 text-[1rem] text-ink-soft">
            Le kente éwé se tisse à la main, bande après bande, fil après fil. C’est l’idée de Dhiki : on ne répare pas tout d’un coup, on retisse un peu chaque jour.
          </p>
        }
        visuel={<Tissage colonnes={40} rangees={3} taille={34} ecart={3} seed={19} anime className="block h-[108px] w-full sm:h-[110px]" titre="Motifs tissés inspirés du kente éwé" />}
      />

      <section className="conteneur section-suite grid gap-4 lg:grid-cols-12 lg:gap-12" aria-labelledby="mission-titre">
        <h2 id="mission-titre" className="titre-section lg:col-span-4">
          Notre mission
        </h2>
        <div className="lg:col-span-8">
          <p className="font-display text-[1.2rem] leading-snug font-medium text-ink sm:text-[1.35rem]">
            Offrir à toute personne qui en a besoin un lieu sûr, sans jugement, accessible gratuitement, où prendre soin de sa santé mentale à son rythme.
          </p>
          <p className="mt-4 max-w-[65ch] text-[1.0625rem] leading-[1.7] text-ink-soft">
            Un endroit où l’on peut souffler, se retrouver et aller un peu mieux. Dhiki s’adresse d’abord aux jeunes de 12 à 25 ans, mais aussi à tous ceux qui cherchent un moment pour souffler. Au Togo, en Afrique, et au-delà.
          </p>
        </div>
      </section>

      <section className="conteneur section-suite" aria-labelledby="offre-titre">
        <h2 id="offre-titre" className="titre-section">
          Ce que tu trouves ici
        </h2>
        <ul className="mt-6 grid gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-12">
          {OFFRES.map(({ chiffre, unite, titre, texte, to, papier, largeur }) => (
            <li key={to} className={largeur}>
              <Link
                to={to}
                className="group flex h-full flex-col justify-between gap-5 rounded-(--radius-card) p-5 transition-transform duration-300 ease-(--ease-out) hover:-translate-y-0.5 active:scale-[0.985] sm:min-h-[12.5rem] sm:gap-6 sm:rounded-(--radius-panel) sm:p-7"
                style={{ background: papier.teinte, color: papier.encre }}
              >
                <p className="font-display leading-none font-semibold">
                  <span className="text-[2.4rem] tracking-tight sm:text-[3rem]">{chiffre}</span>
                  <span className="ml-2 text-[1rem] opacity-70">{unite}</span>
                </p>
                <div>
                  <h3 className="flex items-center gap-2 text-[1.15rem] font-semibold sm:text-[1.25rem]" style={{ color: papier.encre }}>
                    {titre}
                    <ArrowRight size={17} className="shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </h3>
                  <p className="mt-1 max-w-[48ch] opacity-80">{texte}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="conteneur section-suite" aria-labelledby="valeurs-titre">
        <h2 id="valeurs-titre" className="titre-section">
          Ce qui ne changera pas
        </h2>
        <dl className="mt-6 grid border-t border-line sm:mt-8">
          {VALEURS.map((v) => (
            <div key={v.titre} className="grid gap-1 border-b border-line py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-baseline md:gap-10 md:py-5">
              <dt className="font-display text-[1.3rem] leading-tight font-semibold sm:text-[1.5rem]">{v.titre}</dt>
              <dd className="max-w-[56ch] text-ink-soft">{v.texte}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="conteneur grid gap-8 lg:grid-cols-12 lg:gap-12" aria-labelledby="qui-titre">
        <div className="lg:col-span-7">
          <h2 id="qui-titre" className="titre-section">
            Qui sommes-nous
          </h2>
          <div className="texte-long mt-4 text-[1.0625rem] leading-[1.7]">
            <p>
              Dhiki est porté par l’<strong>{EDITEUR.nom}</strong>, créée pour donner vie à ce projet et accompagner les jeunes dans leur bien-être mental. Les contenus sont relus, et les réponses aux questions
              rédigées, par des professionnel·les habilité·es, présenté·es dans les <Link to="/mentions-legales#equipe">mentions légales</Link>.
            </p>
            <p>Nous croyons que des outils accessibles, gratuits et adaptés à nos réalités peuvent changer des vies, et que des jeunes qui se sentent bien construisent un avenir meilleur, pour eux et pour leurs communautés.</p>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-4 self-end rounded-(--radius-panel) bg-gold p-6 text-[#161a2e] sm:p-8 lg:col-span-5">
          <p className="font-display text-[1.3rem] leading-tight font-semibold">Une question, une idée, une envie de nous aider&nbsp;?</p>
          <a href={`mailto:${EDITEUR.contact}`} className="btn w-fit bg-[#161a2e] text-white hover:bg-[#161a2e]/90">
            <Mail size={18} aria-hidden="true" />
            {EDITEUR.contact}
          </a>
        </div>
      </section>
    </>
  );
}
