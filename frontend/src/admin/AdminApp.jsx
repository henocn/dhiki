import { RefreshCw } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { Marque } from '../components/layout/Logo.jsx';
import { useTheme } from '../lib/theme.js';
import { messageErreur } from './api.js';
import Coquille from './Coquille.jsx';
import { SqueletteListe } from './composants.jsx';
import { AnnulableProvider, CompteursProvider, TitreProvider } from './contextes.jsx';
import Connexion, { ChoisirMotDePasse } from './pages/Connexion.jsx';
import { BASE } from './outils.js';
import { SessionProvider, useSession } from './session.jsx';

/*
 * Back-office Dhiki (/admin). Bundle séparé du site public.
 * Les écrans sont chargés à la demande ; le menu et les boutons suivent les permissions du rôle.
 */
const Accueil = lazy(() => import('./pages/Accueil.jsx'));
const Urgences = lazy(() => import('./pages/Urgences.jsx'));
const Questions = lazy(() => import('./pages/Questions.jsx'));
const Temoignages = lazy(() => import('./pages/Temoignages.jsx'));
const Articles = lazy(() => import('./pages/Articles.jsx'));
const EditeurArticle = lazy(() => import('./pages/EditeurArticle.jsx'));
const Contacts = lazy(() => import('./pages/Contacts.jsx'));
const Equipe = lazy(() => import('./pages/Equipe.jsx'));
const MonCompte = lazy(() => import('./pages/MonCompte.jsx'));

// Empêche l'indexation du back-office par les moteurs de recherche tant qu'on y est.
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    // Style « outil de travail » propre au back-office (angles plus serrés, boutons plus compacts).
    document.documentElement.classList.add('espace-admin');
    return () => {
      meta.remove();
      document.documentElement.classList.remove('espace-admin');
    };
  }, []);
}

// Écran d'attente pendant la vérification de la session.
function Demarrage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper" role="status" aria-label="Chargement du back-office">
      <Marque taille={48} className="animate-pulse" />
    </div>
  );
}

// Écran affiché si le serveur est injoignable au démarrage.
function ErreurDemarrage() {
  const { erreur, reessayer } = useSession();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
      <Marque taille={48} />
      <h1 className="text-[1.6rem] font-bold">Le back-office ne répond pas</h1>
      <p className="max-w-[42ch] text-ink-soft">{messageErreur(erreur)}</p>
      <button type="button" className="btn btn-indigo" onClick={reessayer}>
        <RefreshCw size={18} aria-hidden="true" />
        Réessayer
      </button>
    </div>
  );
}

// Attente pendant le chargement d'un écran.
function AttentePage() {
  return <SqueletteListe lignes={4} />;
}

// Page introuvable dans le back-office.
function Introuvable() {
  return <Navigate to={BASE} replace />;
}

// Aiguille selon l'état de la session : connexion, mot de passe à changer, ou back-office.
function Aiguillage() {
  const { statut, peut } = useSession();
  const location = useLocation();

  if (statut === 'chargement') return <Demarrage />;
  if (statut === 'erreur') return <ErreurDemarrage />;
  if (statut === 'mot-de-passe') return <ChoisirMotDePasse />;
  if (statut === 'anonyme') {
    if (location.pathname === `${BASE}/connexion`) return <Connexion />;
    const retour = `${location.pathname}${location.search}`;
    const cible = retour === BASE || retour === `${BASE}/` ? `${BASE}/connexion` : `${BASE}/connexion?retour=${encodeURIComponent(retour)}`;
    return <Navigate to={cible} replace />;
  }

  // Protège une route par une permission : sinon retour à l'accueil.
  const garde = (ok, element) => (ok ? element : <Navigate to={BASE} replace />);
  const questions = peut('questions_publiques') || peut('questions_confidentielles');

  return (
    <CompteursProvider>
      <TitreProvider>
        <Routes>
          <Route path="connexion" element={<Navigate to={BASE} replace />} />
          <Route element={<Coquille />}>
            <Route
              element={
                <Suspense fallback={<AttentePage />}>
                  <Outlet />
                </Suspense>
              }
            >
              <Route index element={<Accueil />} />
              <Route path="urgences" element={garde(peut('urgences'), <Urgences />)} />
              <Route path="questions" element={garde(questions, <Questions />)} />
              <Route path="questions/:type" element={garde(questions, <Questions />)} />
              <Route path="temoignages" element={garde(peut('temoignages'), <Temoignages />)} />
              <Route path="articles" element={garde(peut('articles'), <Articles />)} />
              <Route path="articles/nouveau" element={garde(peut('articles'), <EditeurArticle />)} />
              <Route path="articles/:id" element={garde(peut('articles'), <EditeurArticle />)} />
              <Route path="contacts" element={garde(peut('contacts_urgence'), <Contacts />)} />
              <Route path="equipe" element={garde(peut('utilisateurs'), <Equipe />)} />
              <Route path="compte" element={<MonCompte />} />
              <Route path="*" element={<Introuvable />} />
            </Route>
          </Route>
        </Routes>
      </TitreProvider>
    </CompteursProvider>
  );
}

// Racine du back-office : thème, session, actions annulables, pas d'indexation.
export default function AdminApp() {
  useTheme();
  useNoIndex();
  return (
    <SessionProvider>
      <AnnulableProvider>
        <Aiguillage />
      </AnnulableProvider>
    </SessionProvider>
  );
}
