import { Moon, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { useTheme } from '../../lib/theme.js';
import Tissage from '../illustrations/Tissage.jsx';
import Logo from './Logo.jsx';
import { NAV_LEGALE, NAV_PRINCIPALE, NAV_SECONDAIRE } from './navigation.js';

// Pied de page : lisière tissée, promesse, liens utiles, rappel « ne remplace pas une consultation ».
export default function Footer() {
  const { theme, basculer } = useTheme();
  return (
    <footer className="mt-24 bg-indigo-deep pb-28 text-white/80 lg:pb-10">
      <Tissage colonnes={60} rangees={1} taille={16} seed={21} className="block h-4 w-full" />
      <div className="conteneur grid gap-12 pt-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="grid content-start gap-4">
          <Logo clair />
          <p className="max-w-[34ch] text-[1.02rem] text-white/75">Un espace gratuit et anonyme pour comprendre ce que tu ressens. Né à Lomé, pensé pour les 12-25 ans.</p>
          <button type="button" onClick={basculer} className="btn btn-sombre btn-sm w-fit">
            {theme === 'nuit' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {theme === 'nuit' ? 'Mode jour' : 'Mode nuit'}
          </button>
        </div>
        {[
          ['Découvrir', NAV_PRINCIPALE],
          ['Être accompagné·e', NAV_SECONDAIRE],
          ['Tes droits', NAV_LEGALE],
        ].map(([titre, liens]) => (
          <div key={titre}>
            <p className="mb-4 font-display text-[1.05rem] font-bold text-white">{titre}</p>
            <ul className="grid gap-2.5">
              {liens.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-white/70 transition-colors hover:text-white">
                    {l.libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="conteneur mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[0.9rem] text-white/55">
        <p>Dhiki ne remplace ni une consultation ni les secours. En danger immédiat : 117 (police) ou 118 (pompiers).</p>
        <p>© {new Date().getFullYear()} Association Dhiki Togo</p>
      </div>
    </footer>
  );
}
