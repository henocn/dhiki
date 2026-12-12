import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/layout/Layout.jsx';
import { Chargement } from './components/ui.jsx';
import { precharger } from './lib/api.js';
import Accueil from './pages/Accueil.jsx';

/*
 * Toutes les pages sauf l'accueil sont chargées à la demande : la première visite reste légère,
 * même en 3G. Le back-office (/admin) est un bundle séparé que le public ne télécharge jamais.
 * Sur le sous-domaine « admin. », la racine mène directement au back-office.
 */
const Explorer = lazy(() => import('./pages/Explorer.jsx'));
const Rubrique = lazy(() => import('./pages/Rubrique.jsx'));
const Article = lazy(() => import('./pages/Article.jsx'));
const Outils = lazy(() => import('./pages/Outils.jsx'));
const Exercice = lazy(() => import('./pages/Exercice.jsx'));
const FaireLePoint = lazy(() => import('./pages/faire-le-point/FaireLePoint.jsx'));
const Questions = lazy(() => import('./pages/Questions.jsx'));
const MonEspace = lazy(() => import('./pages/MonEspace.jsx'));
const Aide = lazy(() => import('./pages/Aide.jsx'));
const AiderUnProche = lazy(() => import('./pages/AiderUnProche.jsx'));
const APropos = lazy(() => import('./pages/APropos.jsx'));
const Confidentialite = lazy(() => import('./pages/Confidentialite.jsx'));
const MentionsLegales = lazy(() => import('./pages/MentionsLegales.jsx'));
const NavigationSure = lazy(() => import('./pages/NavigationSure.jsx'));
const MotDePasse = lazy(() => import('./pages/MotDePasse.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

const SOUS_DOMAINE_ADMIN = typeof window !== 'undefined' && window.location.hostname.startsWith('admin.');

// Écran d'attente pendant le chargement d'une page.
function Attente() {
  return (
    <div className="conteneur py-16">
      <Chargement lignes={4} className="max-w-[620px]" />
    </div>
  );
}

// Pendant un temps mort, charge à l'avance les pages et contenus les plus visités :
// le passage d'une page à l'autre devient immédiat. Rien n'est préchargé en mode « économie de données ».
function usePrechargement() {
  useEffect(() => {
    if (navigator.connection?.saveData || window.location.pathname.startsWith('/admin')) return undefined;
    const lancer = () => {
      precharger('/rubriques');
      precharger('/exercices');
      import('./pages/Explorer.jsx');
      import('./pages/Rubrique.jsx');
      import('./pages/Article.jsx');
      import('./pages/Outils.jsx');
      import('./pages/Exercice.jsx');
      import('./pages/Questions.jsx');
      import('./pages/MonEspace.jsx');
      import('./pages/faire-le-point/FaireLePoint.jsx');
    };
    const id = window.requestIdleCallback ? window.requestIdleCallback(lancer, { timeout: 4000 }) : setTimeout(lancer, 2500);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
}

// Déclare les routes du site public et du back-office.
export default function App() {
  usePrechargement();
  return (
    <Suspense fallback={<Attente />}>
      <Routes>
        <Route path="admin/*" element={<AdminApp />} />
        <Route element={<Layout />}>
          <Route index element={SOUS_DOMAINE_ADMIN ? <Navigate to="/admin" replace /> : <Accueil />} />
          <Route path="explorer" element={<Explorer />} />
          <Route path="rubriques" element={<Navigate to="/explorer" replace />} />
          <Route path="rubriques/:slug" element={<Rubrique />} />
          <Route path="articles/:slug" element={<Article />} />
          <Route path="outils" element={<Outils />} />
          <Route path="exercices/:slug" element={<Exercice />} />
          <Route path="faire-le-point" element={<FaireLePoint />} />
          <Route path="questions" element={<Questions />} />
          <Route path="mon-espace" element={<MonEspace />} />
          <Route path="mes-ecrits" element={<Navigate to="/mon-espace#ecrits" replace />} />
          <Route path="aide" element={<Aide />} />
          <Route path="aider-un-proche" element={<AiderUnProche />} />
          <Route path="a-propos" element={<APropos />} />
          <Route path="confidentialite" element={<Confidentialite />} />
          <Route path="mentions-legales" element={<MentionsLegales />} />
          <Route path="navigation-sure" element={<NavigationSure />} />
          <Route path="mot-de-passe" element={<MotDePasse />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
