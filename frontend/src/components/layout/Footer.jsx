import { Moon, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { useTheme } from '../../lib/theme.js';
import Tissage from '../illustrations/Tissage.jsx';
import Logo from './Logo.jsx';
import { NAV_LEGALE, NAV_PRINCIPALE, NAV_SECONDAIRE } from './navigation.js';

// Pied de page : lisière tissée, une phrase en grand, les liens utiles, le rappel « ne remplace pas une consultation ».
export default function Footer() {
  const { theme, basculer } = useTheme();
  return (
    <footer className="mt-[clamp(3.5rem,8vw,6rem)] bg-indigo-deep pb-28 text-white/80 lg:pb-10">
      <Tissage colonnes={60} rangees={1} taille={16} seed={21} className="block h-4 w-full" />
      <div className="conteneur grid gap-x-16 gap-y-12 pt-14 lg:grid-cols-[1.15fr_1.6fr] lg:pt-20">
        <div className="grid content-start justify-items-start gap-7">
          <p className="max-w-[13ch] font-display text-[clamp(2.1rem,3.9vw,3.2rem)] leading-[1.05] tracking-[-0.022em] text-white">Tu n’as pas à traverser ça seul·e.</p>
          <button type="button" onClick={basculer} className="btn btn-sombre btn-sm">
            {theme === 'nuit' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {theme === 'nuit' ? 'Mode jour' : 'Mode nuit'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:pt-2">
          {[
            ['Découvrir', NAV_PRINCIPALE],
            ['Être accompagné·e', NAV_SECONDAIRE],
            ['Tes droits', NAV_LEGALE],
          ].map(([titre, liens]) => (
            <div key={titre}>
              <p className="mb-3.5 text-[0.9rem] text-white/45">{titre}</p>
              <ul className="grid gap-2.5">
                {liens.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-white/85 underline decoration-transparent decoration-1 underline-offset-[5px] transition-colors hover:text-white hover:decoration-white/50">
                      {l.libelle}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="conteneur mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/10 pt-6 text-[0.9rem] text-white/55 lg:mt-20">
        <Logo clair />
        <p className="grow basis-[28rem]">Dhiki ne remplace ni une consultation ni les secours. En danger immédiat : 117 (police) ou 118 (pompiers).</p>
        <p>© {new Date().getFullYear()} Association Dhiki Togo</p>
      </div>
    </footer>
  );
}
