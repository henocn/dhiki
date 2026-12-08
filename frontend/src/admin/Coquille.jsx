import {
  ChevronDown,
  ExternalLink,
  House,
  Keyboard,
  LogOut,
  Menu as IconeMenu,
  MessagesSquare,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Quote,
  Siren,
  Sun,
  UserRound,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Marque } from '../components/layout/Logo.jsx';
import { useTheme } from '../lib/theme.js';
import { Avatar, Fenetre, Pastille, Touche } from './composants.jsx';
import { useActionAnnulable, useCompteurs, useTitreCourant } from './contextes.jsx';
import { useRaccourcis } from './hooks.js';
import { BASE, libelleRole, urlSite } from './outils.js';
import { useSession } from './session.jsx';

/* Menu principal : chaque entrée n'apparaît que si le rôle a la permission correspondante. */
const NAVIGATION = [
  { to: BASE, fin: true, libelle: 'Accueil', icone: House, visible: () => true },
  { to: `${BASE}/urgences`, libelle: 'Urgences', icone: Siren, visible: (peut) => peut('urgences'), compteur: (a) => a.urgencesNouvelles, ton: 'clay' },
  {
    to: `${BASE}/questions`,
    libelle: 'Questions',
    icone: MessagesSquare,
    visible: (peut) => peut('questions_publiques') || peut('questions_confidentielles'),
    compteur: (a) => (a.questionsPubliquesAModerer ?? 0) + (a.questionsConfidentiellesSansReponse ?? 0),
  },
  { to: `${BASE}/temoignages`, libelle: 'Témoignages', icone: Quote, visible: (peut) => peut('temoignages'), compteur: (a) => a.temoignagesAModerer },
  { to: `${BASE}/articles`, libelle: 'Articles', icone: Newspaper, visible: (peut) => peut('articles') },
  { to: `${BASE}/contacts`, libelle: 'Contacts d’urgence', icone: Phone, visible: (peut) => peut('contacts_urgence') },
  { to: `${BASE}/equipe`, libelle: 'Équipe', icone: Users, visible: (peut) => peut('utilisateurs') },
];

const CLE_REPLIE = 'dhiki-admin-menu-replie';

// Lit la préférence « menu replié » enregistrée sur l'appareil.
function lireReplie() {
  try {
    return localStorage.getItem(CLE_REPLIE) === '1';
  } catch {
    return false;
  }
}

// Pastille de compteur à côté d'une entrée du menu.
function Compteur({ n, ton, replie }) {
  if (!n) return null;
  const couleur = ton === 'clay' ? 'bg-clay text-on-clay' : 'bg-gold text-[#161a2e]';
  if (replie) return <span className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ${ton === 'clay' ? 'bg-clay' : 'bg-gold'}`} aria-hidden="true" />;
  return <span className={`ml-auto rounded-full px-2 py-0.5 text-[0.78rem] leading-none font-bold ${couleur}`}>{n > 99 ? '99+' : n}</span>;
}

// Barre latérale (ordinateur) : logo, menu, lien vers le site et bouton pour la replier.
function BarreLaterale({ entrees, aFaire, replie, basculer }) {
  return (
    <aside className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-surface transition-[width] duration-200 ease-(--ease-out) lg:flex ${replie ? 'w-[76px]' : 'w-[248px]'}`}>
      <Link to={BASE} className={`flex h-16 shrink-0 items-center gap-2.5 ${replie ? 'justify-center' : 'px-5'}`} aria-label="DHIKI Admin, accueil">
        <Marque taille={32} />
        {!replie && (
          <span className="flex items-baseline gap-2">
            <span className="font-display text-[1.35rem] leading-none font-extrabold tracking-[-0.03em]">dhiki</span>
            <span className="text-[0.85rem] font-semibold text-ink-soft">Admin</span>
          </span>
        )}
      </Link>
      <nav aria-label="Menu du back-office" className="flex-1 overflow-y-auto px-3 py-3">
        <ul className="grid gap-1">
          {entrees.map((e) => {
            const n = e.compteur?.(aFaire);
            return (
              <li key={e.to}>
                <NavLink
                  to={e.to}
                  end={e.fin}
                  title={replie ? e.libelle : undefined}
                  aria-label={replie ? `${e.libelle}${n ? ` (${n} à traiter)` : ''}` : undefined}
                  className={({ isActive }) =>
                    `relative flex min-h-11 items-center gap-3 rounded-xl text-[0.98rem] transition-colors ${replie ? 'justify-center' : 'px-3'} ${
                      isActive ? 'bg-indigo-tint font-semibold text-indigo' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'
                    }`
                  }
                >
                  <e.icone size={20} aria-hidden="true" className="shrink-0" />
                  {!replie && <span className="truncate">{e.libelle}</span>}
                  <Compteur n={n} ton={e.ton} replie={replie} />
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="grid gap-1 border-t border-line px-3 py-3">
        <a href={urlSite()} target="_blank" rel="noreferrer" className={`flex min-h-11 items-center gap-3 rounded-xl text-[0.95rem] text-ink-soft hover:bg-surface-2 hover:text-ink ${replie ? 'justify-center' : 'px-3'}`} title={replie ? 'Voir le site' : undefined}>
          <ExternalLink size={19} aria-hidden="true" />
          {!replie && 'Voir le site'}
          {replie && <span className="sr-only">Voir le site</span>}
        </a>
        <button type="button" onClick={basculer} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl text-[0.95rem] text-ink-soft hover:bg-surface-2 hover:text-ink ${replie ? 'justify-center' : 'px-3'}`} aria-label={replie ? 'Déplier le menu' : 'Replier le menu'}>
          {replie ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={19} aria-hidden="true" />}
          {!replie && 'Replier le menu'}
        </button>
      </div>
    </aside>
  );
}

// Barre d'onglets (téléphone) : les entrées principales, et « Plus » pour le reste.
function BarreOnglets({ entrees, aFaire, ouvrirPlus }) {
  const principales = entrees.length > 5 ? entrees.slice(0, 4) : entrees;
  const avecPlus = entrees.length > 5;
  return (
    <nav aria-label="Menu du back-office" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="flex">
        {principales.map((e) => {
          const n = e.compteur?.(aFaire);
          return (
            <li key={e.to} className="flex-1">
              <NavLink
                to={e.to}
                end={e.fin}
                className={({ isActive }) => `relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.74rem] font-medium ${isActive ? 'text-indigo' : 'text-ink-soft'}`}
              >
                <span className="relative">
                  <e.icone size={22} aria-hidden="true" />
                  {n ? (
                    <span className={`absolute -top-1.5 -right-2.5 min-w-4.5 rounded-full px-1 text-center text-[0.68rem] leading-[1.15rem] font-bold ${e.ton === 'clay' ? 'bg-clay text-on-clay' : 'bg-gold text-[#161a2e]'}`}>
                      {n > 99 ? '99+' : n}
                    </span>
                  ) : null}
                </span>
                {e.libelle.replace('Contacts d’urgence', 'Contacts')}
              </NavLink>
            </li>
          );
        })}
        {avecPlus && (
          <li className="flex-1">
            <button type="button" onClick={ouvrirPlus} className="flex min-h-16 w-full cursor-pointer flex-col items-center justify-center gap-1 text-[0.74rem] font-medium text-ink-soft">
              <IconeMenu size={22} aria-hidden="true" />
              Plus
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}

// Menu de la personne connectée : identité, mode jour/nuit, compte, déconnexion.
function MenuUtilisateur({ ouvrirAide }) {
  const { utilisateur, deconnexion } = useSession();
  const { vider } = useActionAnnulable();
  const { theme, basculer } = useTheme();
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef(null);

  useEffect(() => {
    if (!ouvert) return undefined;
    // Ferme le menu au clic à l'extérieur ou sur Échap.
    const surClic = (e) => !zone.current?.contains(e.target) && setOuvert(false);
    const surTouche = (e) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('mousedown', surClic);
    document.addEventListener('keydown', surTouche);
    return () => {
      document.removeEventListener('mousedown', surClic);
      document.removeEventListener('keydown', surTouche);
    };
  }, [ouvert]);

  const item = 'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[0.96rem] text-ink hover:bg-surface-2';
  return (
    <div className="relative" ref={zone}>
      <button type="button" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert} aria-haspopup="true" className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full py-1 pr-2 pl-1 hover:bg-surface-2">
        <Avatar nom={utilisateur.nom} />
        <span className="hidden text-[0.95rem] font-semibold sm:inline">{utilisateur.nom.split(' ')[0]}</span>
        <ChevronDown size={16} aria-hidden="true" className="hidden text-ink-soft sm:inline" />
        <span className="sr-only">Ouvrir le menu de mon compte</span>
      </button>
      {ouvert && (
        <div className="absolute top-full right-0 z-50 mt-2 w-[290px] rounded-(--radius-card) border border-line bg-surface p-2 shadow-lift animate-fondu">
          <div className="flex items-center gap-3 px-3 pt-2 pb-3">
            <Avatar nom={utilisateur.nom} taille="size-11" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{utilisateur.nom}</p>
              <p className="truncate text-[0.85rem] text-ink-soft">{utilisateur.email}</p>
              <Pastille ton="indigo" className="mt-1">
                {libelleRole(utilisateur.role)}
              </Pastille>
            </div>
          </div>
          <div className="grid gap-0.5 border-t border-line pt-2">
            <button type="button" className={item} onClick={basculer}>
              {theme === 'nuit' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
              {theme === 'nuit' ? 'Passer en mode jour' : 'Passer en mode nuit'}
            </button>
            <Link to={`${BASE}/compte`} className={item} onClick={() => setOuvert(false)}>
              <UserRound size={18} aria-hidden="true" />
              Mon compte et mot de passe
            </Link>
            <button
              type="button"
              className={`${item} hidden lg:flex`}
              onClick={() => {
                setOuvert(false);
                ouvrirAide();
              }}
            >
              <Keyboard size={18} aria-hidden="true" />
              Raccourcis clavier
            </button>
            <button
              type="button"
              className={`${item} text-clay`}
              onClick={async () => {
                await vider();
                deconnexion();
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              Se déconnecter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Fenêtre d'aide qui liste les raccourcis clavier.
function AideRaccourcis({ ouvert, onFermer }) {
  const lignes = [
    ['j', 'Élément suivant dans une liste'],
    ['k', 'Élément précédent'],
    ['Entrée', 'Ouvrir l’élément sélectionné'],
    ['Échap', 'Fermer le détail ou une fenêtre'],
    ['/', 'Chercher (articles)'],
    ['Ctrl + S', 'Enregistrer un article'],
    ['?', 'Afficher cette aide'],
  ];
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titre="Raccourcis clavier" largeur="max-w-[460px]">
      <p className="mb-4 text-ink-soft">Facultatifs : tout reste faisable avec les boutons.</p>
      <dl className="grid gap-2.5">
        {lignes.map(([t, d]) => (
          <div key={t} className="flex items-center justify-between gap-4">
            <dt className="text-[0.96rem]">{d}</dt>
            <dd>
              <Touche>{t}</Touche>
            </dd>
          </div>
        ))}
      </dl>
    </Fenetre>
  );
}

// Feuille « Plus » (téléphone) : les entrées qui ne tiennent pas dans la barre d'onglets.
function FeuillePlus({ ouvert, onFermer, entrees, aFaire }) {
  const { theme, basculer } = useTheme();
  const item = 'flex min-h-13 w-full items-center gap-3 rounded-2xl px-4 text-left text-[1.02rem] font-medium hover:bg-surface-2';
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titre="Menu" largeur="max-w-[420px]">
      <ul className="grid gap-1">
        {entrees.map((e) => {
          const n = e.compteur?.(aFaire);
          return (
            <li key={e.to}>
              <NavLink to={e.to} end={e.fin} onClick={onFermer} className={({ isActive }) => `${item} ${isActive ? 'bg-indigo-tint text-indigo' : ''}`}>
                <e.icone size={20} aria-hidden="true" />
                {e.libelle}
                <Compteur n={n} ton={e.ton} />
              </NavLink>
            </li>
          );
        })}
        <li className="mt-2 border-t border-line pt-2">
          <NavLink to={`${BASE}/compte`} onClick={onFermer} className={item}>
            <UserRound size={20} aria-hidden="true" />
            Mon compte
          </NavLink>
        </li>
        <li>
          <button type="button" className={item} onClick={basculer}>
            {theme === 'nuit' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
            {theme === 'nuit' ? 'Mode jour' : 'Mode nuit'}
          </button>
        </li>
        <li>
          <a href={urlSite()} target="_blank" rel="noreferrer" className={item}>
            <ExternalLink size={20} aria-hidden="true" />
            Voir le site
          </a>
        </li>
      </ul>
    </Fenetre>
  );
}

// Structure commune des écrans connectés : menu, barre du haut, contenu.
export default function Coquille() {
  const { peut } = useSession();
  const { aFaire } = useCompteurs();
  const titre = useTitreCourant();
  const location = useLocation();
  const [replie, setReplie] = useState(lireReplie);
  const [aide, setAide] = useState(false);
  const [plus, setPlus] = useState(false);
  const entrees = NAVIGATION.filter((e) => e.visible(peut));

  useRaccourcis({ '?': () => setAide(true) });

  // Remonte en haut de page à chaque changement d'écran (sauf simple changement de filtre).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Replie ou déplie la barre latérale et mémorise le choix.
  function basculerReplie() {
    setReplie((r) => {
      try {
        localStorage.setItem(CLE_REPLIE, r ? '0' : '1');
      } catch {
        /* stockage indisponible */
      }
      return !r;
    });
  }

  return (
    <div className="min-h-dvh bg-paper">
      <a href="#contenu-admin" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[500] focus:rounded-full focus:bg-indigo focus:px-4 focus:py-2 focus:text-on-indigo">
        Aller au contenu
      </a>
      <BarreLaterale entrees={entrees} aFaire={aFaire} replie={replie} basculer={basculerReplie} />
      <div className={`transition-[padding] duration-200 ease-(--ease-out) ${replie ? 'lg:pl-[76px]' : 'lg:pl-[248px]'}`}>
        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Link to={BASE} className="lg:hidden" aria-label="DHIKI Admin, accueil">
              <Marque taille={30} />
            </Link>
            <h1 className="min-w-0 flex-1 truncate font-display text-[1.2rem] font-bold sm:text-[1.35rem]">{titre}</h1>
            <a href={urlSite()} target="_blank" rel="noreferrer" className="btn btn-discret btn-sm hidden sm:inline-flex">
              <ExternalLink size={16} aria-hidden="true" />
              Voir le site
            </a>
            <MenuUtilisateur ouvrirAide={() => setAide(true)} />
          </div>
        </header>
        <main id="contenu-admin" className="mx-auto max-w-[1320px] px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16">
          <Outlet />
        </main>
      </div>
      <BarreOnglets entrees={entrees} aFaire={aFaire} ouvrirPlus={() => setPlus(true)} />
      <FeuillePlus ouvert={plus} onFermer={() => setPlus(false)} entrees={entrees} aFaire={aFaire} />
      <AideRaccourcis ouvert={aide} onFermer={() => setAide(false)} />
    </div>
  );
}
