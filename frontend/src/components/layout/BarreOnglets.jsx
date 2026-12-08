import { NavLink } from 'react-router';
import { FilKente } from '../ui.jsx';
import { NAV_PRINCIPALE } from './navigation.js';

// Barre d'onglets mobile (en bas, à portée de pouce), masquée sur grand écran. L'onglet actif porte le fil kente.
export default function BarreOnglets() {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-[90] border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-[560px] grid-cols-5">
        {NAV_PRINCIPALE.map(({ to, libelle, icone: Icone, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex min-h-[62px] flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold transition-colors ${isActive ? 'text-ink' : 'text-ink-faint'}`
              }
            >
              {({ isActive }) => (
                <>
                  <FilKente actif={isActive} className="absolute top-0 left-1/2 w-10 -translate-x-1/2 rounded-t-none" />
                  <Icone size={21} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                  {libelle}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
