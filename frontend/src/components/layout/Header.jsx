import { LifeBuoy, Menu, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router";
import { useUrgence } from "../urgence/UrgenceContext.jsx";
import Logo from "./Logo.jsx";
import { NAV_PRINCIPALE, NAV_SECONDAIRE } from "./navigation.js";

/*
 * En-tête : logo, navigation (ordinateur), recherche et « Urgence ».
 * Le compte passe par « Mon espace » ; le mode nuit est dans le pied de page.
 * La page active est marquée d'un petit fil tissé aux couleurs du kente.
 * Sur mobile et tablette, la navigation s'ouvre dans un menu plein écran (bouton « Menu »).
 * Sortie rapide : raccourci Maj ×3 sur ordinateur, et bouton dédié sur les pages Aide et Navigation sûre.
 * `surSombre` : en-tête transparent posé sur un bandeau sombre (accueil), jusqu'au défilement.
 */
export default function Header({ onRecherche, surSombre = false }) {
  const { ouvrirUrgence } = useUrgence();
  const [defile, setDefile] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();

  // Le menu se ferme dès qu'on change de page.
  useEffect(() => setMenu(false), [pathname]);

  // Menu ouvert : la page ne défile plus derrière, et Échap le ferme.
  useEffect(() => {
    if (!menu) return undefined;
    document.body.classList.add("no-scroll");
    const surTouche = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", surTouche);
    return () => {
      document.body.classList.remove("no-scroll");
      document.removeEventListener("keydown", surTouche);
    };
  }, [menu]);

  useEffect(() => {
    // Signale que la page a défilé (fond plein + filet sous l'en-tête).
    const surDefilement = () => setDefile(window.scrollY > 24);
    surDefilement();
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => window.removeEventListener("scroll", surDefilement);
  }, []);

  const transparent = surSombre && !defile && !menu;
  const couleurLien = transparent
    ? "text-white/75 hover:text-white"
    : "text-ink-soft hover:text-ink";
  const bouton = transparent ? "text-white hover:bg-white/10" : "";

  return (
    <header
      className={`sticky top-0 z-[100] transition-[background-color,box-shadow,border-color] duration-300 ${
        transparent
          ? "border-b border-transparent bg-transparent"
          : "border-b border-line bg-paper/90 backdrop-blur-xl"
      }`}
      style={
        surSombre
          ? { marginBottom: "calc(-1 * var(--hauteur-entete))" }
          : undefined
      }
    >
      <div className="conteneur flex h-(--hauteur-entete) items-center gap-2">
        <Link
          to="/"
          aria-label="Dhiki, accueil"
          className="mr-auto shrink-0 rounded-xl lg:mr-0"
        >
          <Logo clair={transparent} />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="mx-auto hidden items-center gap-8 lg:flex"
        >
          {NAV_PRINCIPALE.map(({ to, libelle, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group relative py-2 text-[1rem] font-medium transition-colors ${isActive ? (transparent ? "text-white" : "text-ink") : couleurLien}`
              }
            >
              {({ isActive }) => (
                <>
                  {libelle}
                  <span
                    className={`absolute -bottom-0.5 left-0 flex h-[3px] w-full overflow-hidden rounded-full transition-[opacity,transform] duration-300 ${
                      isActive
                        ? "opacity-100"
                        : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-40"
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
          <button
            type="button"
            className={`btn-icone ${bouton}`}
            onClick={onRecherche}
            aria-label="Rechercher (Ctrl + K)"
          >
            <Search size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={ouvrirUrgence}
            className="btn btn-clay btn-sm ml-1 min-h-9 gap-1.5 px-3.5 text-[0.88rem] sm:ml-2 sm:min-h-10 sm:px-4 sm:text-[0.92rem]"
          >
            <LifeBuoy
              size={17}
              className="max-[399px]:hidden"
              aria-hidden="true"
            />
            Urgence
          </button>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            className={`btn-icone -mr-2 ml-1 lg:hidden ${bouton}`}
            aria-expanded={menu}
            aria-controls="menu-principal"
            aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {menu ? (
              <X size={24} aria-hidden="true" />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Rendu dans <body> : le flou de l'en-tête enfermerait sinon le panneau dans sa hauteur. */}
      {menu &&
        createPortal(
          <nav
            id="menu-principal"
            aria-label="Menu"
            className="fixed inset-x-0 top-(--hauteur-entete) bottom-0 z-[99] animate-fondu overflow-y-auto border-t border-line bg-paper lg:hidden"
          >
            <div className="conteneur flex min-h-full flex-col py-8">
              <ul className="grid">
                {NAV_PRINCIPALE.map(({ to, libelle, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end}
                      className={({ isActive }) =>
                        `block border-b border-line py-4 font-display text-[1.75rem] leading-tight tracking-[-0.01em] ${isActive ? "text-ink" : "text-ink-soft hover:text-ink"}`
                      }
                    >
                      {libelle}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <ul className="mt-8 grid gap-1">
                {NAV_SECONDAIRE.map(({ to, libelle }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="block py-2 text-[1.02rem] text-ink-soft hover:text-ink"
                    >
                      {libelle}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>,
          document.body,
        )}
    </header>
  );
}
