import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import RechercheContenus from '../components/contenus/RechercheContenus.jsx';
import Tissage from '../components/illustrations/Tissage.jsx';

const PISTES = [
  { to: '/', libelle: 'Accueil', texte: 'Repartir du début' },
  { to: '/explorer', libelle: 'Explorer', texte: 'Les huit thèmes' },
  { to: '/outils', libelle: 'Outils', texte: 'Des exercices courts' },
  { to: '/aide', libelle: 'Trouver de l’aide', texte: 'Parler à quelqu’un' },
];

// Page introuvable : un morceau de tissu manque, mais on retrouve vite le fil.
export default function NotFound() {
  return (
    <div className="conteneur grid gap-12 pt-12 pb-4 sm:pt-20 lg:grid-cols-12 lg:items-center lg:gap-12">
      <div className="lg:col-span-7">
        <h1 className="max-w-[15ch] text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[1.04] font-semibold tracking-[-0.022em]">Cette page s’est perdue en chemin.</h1>
        <p className="intro-section mt-6">Le lien est peut-être ancien, ou il manque une lettre. Ce n’est pas grave : dis-nous ce que tu cherches.</p>
        <RechercheContenus className="mt-8 max-w-[620px]" suggestions={['stress', 'dormir', 'confiance']} />
        <p className="mt-12 font-display text-[1.1rem] font-semibold">Ou reprends le fil ici</p>
        <ul className="mt-3 grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
          {PISTES.map(({ to, libelle, texte }) => (
            <li key={to} className="border-b border-line">
              <Link to={to} className="group flex min-h-16 items-center gap-4 py-3">
                <span className="grow">
                  <strong className="block font-display text-[1.2rem] font-semibold transition-colors group-hover:text-indigo">{libelle}</strong>
                  <span className="text-[0.92rem] text-ink-soft">{texte}</span>
                </span>
                <ArrowRight size={18} className="text-ink-faint transition-transform group-hover:translate-x-1 group-hover:text-indigo" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto hidden w-full max-w-[400px] rotate-2 lg:col-span-5 lg:block" aria-hidden="true">
        <div className="overflow-hidden rounded-[6px] bg-indigo-deep p-5 shadow-lift">
          <Tissage colonnes={6} rangees={6} taille={56} ecart={6} seed={404} className="block w-full" />
        </div>
        <span className="absolute top-[calc(20px+(100%-40px)*2/6)] left-[calc(20px+(100%-40px)*3/6)] size-[calc((100%-40px)/6-6px)] rotate-6 rounded-md border-2 border-dashed border-gold bg-paper" />
      </div>
    </div>
  );
}
