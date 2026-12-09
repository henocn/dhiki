import { LifeBuoy, Moon, Search, Sun, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { ouvrirCompte, useCompte } from '../../lib/compte.js';
import { useTheme } from '../../lib/theme.js';
import { useUrgence } from '../urgence/UrgenceContext.jsx';
import Logo from './Logo.jsx';
import { NAV_PRINCIPALE } from './navigation.js';

/*
 * En-tête : logo, navigation (ordinateur), recherche, mode nuit et « J'ai besoin d'aide ».
 * La page active est marquée d'un petit fil tissé aux couleurs du kente.
 * Sur mobile, la navigation passe dans la barre d'onglets du bas ; l'aide reste en haut.
 * La sortie rapide reste disponible au clavier (Maj ×3) et sur les pages Aide et Navigation sûre.
 * `surSombre` : en-tête transparent posé sur un bandeau sombre (accueil), jusqu'au défilement.
 */
export default function Header({ onRecherche, surSombre = false }) {
  const { ouvrirUrgence } = useUrgence();
  const { theme, basculer } = useTheme();
  const { compte } = useCompte();
  const [defile, setDefile] = useState(false);

  useEffect(() => {
    // Signale que la page a défilé (fond plein + filet sous l'en-tête).
    const surDefilement = () => setDefile(window.scrollY > 24);
    surDefilement();
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => window.removeEventListener('scroll', surDefilement);
  }, []);

  const transparent = surSombre && !defile;
  const couleurLien = transparent ? 'text-white/75 hover:text-white' : 'text-ink-soft hover:text-ink';
  const bouton = transparent ? 'text-white hover:bg-white/10' : '';

  return (
    <header
      className={`sticky top-0 z-[100] transition-[background-color,box-shadow,border-color] duration-300 ${
        transparent ? 'border-b border-transparent bg-transparent' : 'border-b border-line bg-paper/90 backdrop-blur-xl'
      }`}
      style={surSombre ? { marginBottom: 'calc(-1 * var(--hauteur-entete))' } : undefined}
    >
      <div className="conteneur flex h-(--hauteur-entete) items-center gap-2">
        <Link to="/" aria-label="Dhiki, accueil" className="mr-auto shrink-0 rounded-xl lg:mr-0">
          <Logo clair={transparent} />
        </Link>

        <nav aria-label="Navigation principale" className="mx-auto hidden items-center gap-8 lg:flex">
          {NAV_PRINCIPALE.map(({ to, libelle, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group relative py-2 text-[1rem] font-medium transition-colors ${isActive ? (transparent ? 'text-white' : 'text-ink') : couleurLien}`
              }
            >
              {({ isActive }) => (
                <>
                  {libelle}
                  <span
                    className={`absolute -bottom-0.5 left-0 flex h-[3px] w-full overflow-hidden rounded-full transition-[opacity,transform] duration-300 ${
                      isActive ? 'opacity-100' : 'scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-40'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="flex-[3] bg-gold" />
                    <span className="flex-1 bg-clay" />
                    <span className="flex-[2] bg-palm" />
                    <span className="flex-1 bg-lagoon" />
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button type="button" className={`btn-icone ${bouton}`} onClick={onRecherche} aria-label="Rechercher (Ctrl + K)">
            <Search size={20} aria-hidden="true" />
          </button>
          <button type="button" className={`btn-icone hidden sm:inline-flex ${bouton}`} onClick={basculer} aria-label={theme === 'nuit' ? 'Passer en mode jour' : 'Passer en mode nuit'}>
            {theme === 'nuit' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
          </button>
          {compte ? (
            <Link to="/mon-espace" className="ml-1 flex size-9 items-center justify-center rounded-full bg-gold font-display font-bold text-[#161a2e] uppercase" aria-label={`Mon espace (${compte.pseudo})`}>
              {compte.pseudo.slice(0, 1)}
            </Link>
          ) : (
            <button type="button" className={`btn-icone ${bouton}`} onClick={() => ouvrirCompte('connexion')} aria-label="Se connecter">
              <UserRound size={20} aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={ouvrirUrgence} className="btn btn-clay btn-sm ml-2 gap-1.5 px-3 sm:px-4">
            <LifeBuoy size={17} aria-hidden="true" />
            <span className="sm:hidden">Aide</span>
            <span className="hidden sm:inline">J’ai besoin d’aide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
