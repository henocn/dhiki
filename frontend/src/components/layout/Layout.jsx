import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { demarrer } from '../../lib/compte.js';
import { useRaccourciQuitter } from '../../lib/quitter.js';
import ModaleCompte from '../compte/ModaleCompte.jsx';
import { useTheme } from '../../lib/theme.js';
import UrgenceModal from '../urgence/UrgenceModal.jsx';
import BarreOnglets from './BarreOnglets.jsx';
import Footer from './Footer.jsx';
import Header from './Header.jsx';
import Recherche from './Recherche.jsx';

const Assistant = lazy(() => import('../assistant/Assistant.jsx'));

// Pages dont le haut est un bandeau sombre : l'en-tête s'y pose en transparence.
const PAGES_SOMBRES = ['/'];
// Pages immersives (exercices, Faire le point) : pas de pied de page ni d'assistant, pour rester concentré.
const PAGES_IMMERSIVES = [/^\/exercices\//, /^\/faire-le-point/];

// Remonte en haut à chaque changement de page, ou fait défiler jusqu'à l'ancre (#section).
function RemonterEnHaut() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80);
    return () => clearTimeout(id);
  }, [pathname, hash]);
  return null;
}

// Gabarit du site public : en-tête, contenu, pied de page, onglets mobiles, aide, recherche et assistant.
export default function Layout() {
  const { pathname } = useLocation();
  const [recherche, setRecherche] = useState(false);
  useTheme();
  useRaccourciQuitter();

  // Retrouve le compte de la personne (et son espace) au chargement du site.
  useEffect(() => {
    demarrer();
  }, []);

  useEffect(() => {
    // Ouvre la recherche avec Ctrl/⌘ + K.
    const surTouche = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setRecherche(true);
      }
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, []);

  const fermerRecherche = useCallback(() => setRecherche(false), []);
  const immersive = PAGES_IMMERSIVES.some((r) => r.test(pathname));

  return (
    <>
      <a href="#contenu" className="sr-only z-[500] rounded-full bg-ink px-5 py-3 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Aller au contenu
      </a>
      <RemonterEnHaut />
      <Header onRecherche={() => setRecherche(true)} surSombre={PAGES_SOMBRES.includes(pathname)} />
      <main id="contenu" className="min-h-[70dvh]">
        {/* Chaque page arrive par un fondu court (la clé relance l'animation à chaque changement de page). */}
        <div key={pathname} className="page-entree">
          <Outlet />
        </div>
      </main>
      {!immersive && <Footer />}
      {/* Pendant un exercice ou Faire le point, la barre d'onglets s'efface : un seul chemin, on reste concentré. */}
      {!immersive && <BarreOnglets />}
      <UrgenceModal />
      <ModaleCompte />
      <Recherche ouvert={recherche} onFermer={fermerRecherche} />
      {!immersive && (
        <Suspense fallback={null}>
          <Assistant />
        </Suspense>
      )}
    </>
  );
}
