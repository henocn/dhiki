import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { basculerFavori, useEstFavori } from '../lib/local.js';
import { besoinDe, DUREES_TYPE, themeDe } from '../lib/themes.js';
import Embleme from './illustrations/Emblemes.jsx';
import MotifOutil from './illustrations/MotifOutil.jsx';
import { Motif } from './illustrations/Tissage.jsx';
import { lienOutil } from '../lib/outils.js';
import { typo } from '../lib/utils.js';

/* ───────────── États ───────────── */

// Squelette de chargement (pas de spinner : la mise en page reste stable).
export function Chargement({ lignes = 3, className = '' }) {
  return (
    <div className={`grid gap-3 ${className}`} role="status" aria-label="Chargement">
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className="squelette h-5" style={{ width: `${92 - i * 14}%` }} />
      ))}
    </div>
  );
}

// Message d'erreur doux, avec « Réessayer » ; page introuvable pour les 404.
export function EtatErreur({ error, onRetry }) {
  if (error?.status === 404) {
    return (
      <EtatVide titre="Ce contenu n’existe pas (ou plus)." texte="Il a peut-être été déplacé. Tu peux repartir de l’accueil.">
        <Link to="/" className="btn btn-indigo">
          Retour à l’accueil
        </Link>
      </EtatVide>
    );
  }
  const reseau = error?.code === 'NETWORK_ERROR';
  return (
    <div role="alert" className="carte flex flex-col items-start gap-3 p-6">
      <WifiOff className="text-ink-soft" size={26} aria-hidden="true" />
      <p className="font-semibold">{reseau ? 'La connexion semble coupée.' : 'Quelque chose n’a pas marché de notre côté.'}</p>
      <p className="text-ink-soft">{reseau ? 'Vérifie ta connexion, puis réessaie. Rien n’est perdu.' : 'Réessaie dans un instant. Ce n’est pas de ta faute.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-contour btn-sm" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          Réessayer
        </button>
      )}
    </div>
  );
}

// État vide : une phrase, une action, jamais un cul-de-sac. Par défaut, un tissu auquel il manque un carré.
export function EtatVide({ titre, texte, children, illustration }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-(--radius-panel) bg-surface-2 px-6 py-12 text-center">
      {illustration ?? <TissuTroue />}
      <p className="mt-2 font-display text-[1.35rem]">{titre}</p>
      {texte && <p className="max-w-[46ch] text-ink-soft">{texte}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

const TROUS = [
  { type: 'chevrons', fond: '#f2b33d', trame: '#2b3990' },
  { type: 'bandesV', fond: '#16735a', trame: '#cdebe4' },
  null,
  { type: 'losange', fond: '#2b3990', trame: '#f2b33d' },
  { type: 'damier', fond: '#c2412a', trame: '#fbe3a6' },
];

// Petite bande tissée avec un carré manquant, en pointillés : « il manque encore quelque chose ici ».
function TissuTroue() {
  return (
    <svg viewBox="0 0 136 24" className="h-7 w-auto" aria-hidden="true">
      {TROUS.map((b, i) => (
        <g key={i} transform={`translate(${i * 28} 0)`}>
          {b ? (
            <Motif type={b.type} s={24} fond={b.fond} trame={b.trame} />
          ) : (
            <rect x="1" y="1" width="22" height="22" rx="3" fill="none" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
          )}
        </g>
      ))}
    </svg>
  );
}

/* ───────────── Navigation ───────────── */

// Lien « retour » : revient en arrière dans le site si possible, sinon vers fallback.
export function LienRetour({ fallback = '/', libelle = 'Retour', className = '' }) {
  const navigate = useNavigate();
  // Revient à la page précédente ou vers la page de repli.
  function retour(event) {
    event.preventDefault();
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(fallback);
  }
  return (
    <a href={fallback} onClick={retour} className={`inline-flex min-h-11 items-center gap-2 font-semibold text-ink-soft transition-colors hover:text-ink ${className}`}>
      <ArrowLeft size={18} aria-hidden="true" />
      {libelle}
    </a>
  );
}

// Fil tissé aux couleurs du kente : marque l'onglet actif, comme dans l'en-tête (au lieu d'une pilule pleine).
export function FilKente({ actif = true, className = '' }) {
  return (
    <span
      className={`flex h-[3px] overflow-hidden rounded-full transition-[opacity,transform] duration-300 ${
        actif ? 'opacity-100' : 'scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-40'
      } ${className}`}
      aria-hidden="true"
    >
      <span className="flex-[3] bg-gold" />
      <span className="flex-1 bg-clay" />
      <span className="flex-[2] bg-palm" />
      <span className="flex-1 bg-lagoon" />
    </span>
  );
}

// En-tête de section : titre, intro facultative, et un lien discret à droite (`lien={{ to, libelle }}`).
export function EnteteSection({ titre, intro, action, lien, id }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 sm:mb-8">
      <div className="grid gap-2">
        <h2 id={id} className="titre-section">
          {titre}
        </h2>
        {intro && <p className="intro-section">{intro}</p>}
      </div>
      {lien && <LienSuite to={lien.to}>{lien.libelle}</LienSuite>}
      {action}
    </div>
  );
}

// Lien « voir la suite » : du texte souligné et une flèche, jamais un deuxième bouton.
export function LienSuite({ to, children, className = '' }) {
  return (
    <Link to={to} className={`group inline-flex min-h-11 items-center gap-1.5 text-[0.98rem] font-semibold text-ink underline decoration-line decoration-2 underline-offset-[6px] transition-colors hover:decoration-ink ${className}`}>
      {children}
      <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/* ───────────── Cartes ───────────── */

/*
 * Passage d'une affiche à la page de son thème : l'emblème glisse de la carte jusqu'à l'en-tête de la page
 * (View Transitions). Sans prise en charge du navigateur, ou si les animations sont réduites, le lien
 * fonctionne normalement.
 */
function useVersTheme(to) {
  const navigate = useNavigate();
  return (event) => {
    const simple = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (!simple || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const embleme = event.currentTarget.querySelector('svg');
    if (!embleme) return;
    event.preventDefault();
    embleme.style.viewTransitionName = 'embleme-theme';
    document.documentElement.classList.add('en-transition');
    const transition = document.startViewTransition(() => {
      flushSync(() => navigate(to));
      window.scrollTo(0, 0);
    });
    transition.finished.finally(() => document.documentElement.classList.remove('en-transition'));
  };
}

// Pièce de tissu d'un thème : sa couleur, son emblème, son nom en grand. `cousue` : pièce d'un pagne (sans arrondi, voir MosaiqueThemes).
export function CarteTheme({ rubrique, cousue = false, className = '' }) {
  const t = themeDe(rubrique.slug);
  const versTheme = useVersTheme(`/rubriques/${rubrique.slug}`);
  return (
    <Link
      to={`/rubriques/${rubrique.slug}`}
      onClick={versTheme}
      className={`group relative flex min-h-[9rem] flex-col justify-between overflow-hidden p-4 sm:min-h-[14.5rem] sm:p-7 ${cousue ? '' : 'rounded-(--radius-card) transition-transform duration-300 ease-(--ease-out) active:scale-[0.985]'} ${className}`}
      style={{ background: t.teinte, color: t.encre }}
    >
      <Embleme slug={rubrique.slug} className="pointer-events-none ml-auto w-16 transition-transform duration-700 ease-(--ease-out) group-hover:-translate-y-1 group-hover:scale-[1.06] sm:w-[6.5rem]" />
      <div className="mt-3 grid gap-1.5">
        <h3 className="font-display text-[1.2rem] leading-[1.1] font-normal tracking-[-0.015em] sm:text-[1.75rem]" style={{ color: t.encre }}>
          {rubrique.nom}
        </h3>
        <p className="hidden max-w-[34ch] text-[0.95rem] leading-snug opacity-75 sm:block">{rubrique.accroche || t.phrase}</p>
      </div>
    </Link>
  );
}

// Largeurs des pièces sur grand écran (grille de 12) : un rythme irrégulier, comme un pagne cousu.
const LARGEURS_THEMES = ['lg:col-span-5', 'lg:col-span-4', 'lg:col-span-3', 'lg:col-span-3', 'lg:col-span-4', 'lg:col-span-5', 'lg:col-span-6', 'lg:col-span-6'];

// Le pagne des thèmes : huit pièces cousues bord à bord, sans espace. Le même sur l'accueil et sur Explorer.
export function MosaiqueThemes({ rubriques }) {
  if (!rubriques) {
    return <div className="squelette h-[36rem] rounded-(--radius-panel) lg:h-[43.5rem]" role="status" aria-label="Chargement" />;
  }
  return (
    <div className="pagne grid grid-cols-2 overflow-hidden rounded-(--radius-panel) bg-surface-2 nuit:brightness-[0.9] nuit:saturate-[0.92] lg:grid-cols-12">
      {rubriques.map((r, i) => (
        <CarteTheme key={r.slug} rubrique={r} cousue className={LARGEURS_THEMES[i % LARGEURS_THEMES.length]} />
      ))}
    </div>
  );
}

// Carte de lecture « couverture » : le papier du thème, son emblème, le titre et la durée.
export function CarteArticle({ article, rubrique, grande = false, className = '' }) {
  const r = article.rubrique ?? rubrique;
  const t = themeDe(r?.slug);
  return (
    <Link
      to={`/articles/${article.slug}`}
      className={`group relative flex h-full flex-col overflow-hidden rounded-(--radius-panel) p-6 transition-transform duration-300 ease-(--ease-out) hover:-translate-y-0.5 active:scale-[0.985] sm:p-7 ${className}`}
      style={{ background: t.teinte, color: t.encre }}
    >
      {r && (
        <Embleme
          slug={r.slug}
          className={`pointer-events-none shrink-0 transition-transform duration-500 ease-(--ease-out) group-hover:-rotate-3 ${grande ? 'ml-auto w-28 sm:w-36' : 'ml-auto w-24'}`}
        />
      )}
      <div className="mt-auto grid gap-2 pt-6">
        {r && <p className="text-[0.9rem] font-semibold opacity-75">{r.nom}</p>}
        <h3 className={`font-display leading-[1.1] font-normal tracking-[-0.015em] ${grande ? 'max-w-[20ch] text-[clamp(1.7rem,2.8vw,2.3rem)]' : 'text-[1.45rem]'}`} style={{ color: t.encre }}>
          {typo(article.titre)}
        </h3>
        {grande && article.description && <p className="mt-1 line-clamp-2 max-w-[54ch] text-[1rem] opacity-80">{typo(article.description)}</p>}
        <p className="mt-3 flex items-center gap-3 text-[0.92rem] font-semibold">
          <span className="opacity-75">{article.dureeLectureMin ? `${article.dureeLectureMin} min de lecture` : 'Lecture courte'}</span>
          <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </p>
      </div>
    </Link>
  );
}

// Lecture en ligne éditoriale (à placer dans un <li>) : numéro en grand (si donné), titre en serif, début du texte, durée.
export function LigneArticle({ article, rubrique, numero, avecTheme = false }) {
  const r = article.rubrique ?? rubrique;
  const colonnes = numero ? 'grid-cols-[2.25rem_1fr] sm:grid-cols-[3.25rem_1fr_auto]' : 'grid-cols-[1fr] sm:grid-cols-[1fr_auto]';
  return (
    <Link to={`/articles/${article.slug}`} className={`ligne group grid items-start gap-x-4 border-t border-line py-5 sm:gap-x-7 sm:py-6 ${colonnes}`}>
      {numero && (
        <span className="font-display text-[2.3rem] leading-[0.9] text-ink-faint transition-colors group-hover:text-ink sm:text-[2.9rem]" aria-hidden="true">
          {numero}
        </span>
      )}
      <span className="grid gap-1.5">
        <span className="font-display text-[1.3rem] leading-[1.2] tracking-[-0.012em] text-ink sm:text-[1.5rem]">{typo(article.titre)}</span>
        {article.description && <span className="line-clamp-2 max-w-[62ch] text-ink-soft">{typo(article.description)}</span>}
        <span className="mt-0.5 text-[0.9rem] text-ink-faint">
          {avecTheme && r ? `${r.nom}, ` : ''}
          {article.dureeLectureMin ? `${article.dureeLectureMin} min de lecture` : 'Lecture courte'}
        </span>
      </span>
      <ArrowRight size={19} className="mt-2 hidden text-ink-faint transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-ink sm:block" aria-hidden="true" />
    </Link>
  );
}

// Durée d'un exercice en minutes, tirée de sa méta (« … · 5 min ») ou de son type.
export function dureeDe(exercice) {
  const m = (exercice.meta || '').match(/(\d+(?:-\d+)?)\s*min/);
  return m ? m[1] : (DUREES_TYPE[exercice.type] || '').replace(' min', '');
}

// Tuile d'outil : le papier du thème, une petite animation de ce qu'on va faire, la durée en grand.
// petite : version réduite. cousue : pièce d'un pagne (sans arrondi ni soulèvement).
export function CarteOutil({ exercice, detail, petite = false, cousue = false, className = '' }) {
  const t = themeDe(exercice.rubrique?.slug);
  return (
    <Link
      to={lienOutil(exercice.slug, exercice.choix)}
      className={`group flex h-full flex-col ${petite ? 'min-h-[11.5rem] p-4' : 'min-h-[13rem] p-4 sm:min-h-[14.5rem] sm:p-6'} ${cousue ? '' : `transition-transform duration-300 ease-(--ease-out) hover:-translate-y-0.5 active:scale-[0.985] ${petite ? 'rounded-(--radius-card)' : 'rounded-(--radius-card) sm:rounded-(--radius-panel)'}`} ${className}`}
      style={{ background: t.teinte, color: t.encre }}
    >
      <MotifOutil type={exercice.type} couleur={t.encre} accent={t.accent === t.encre ? '#f2b33d' : t.accent} className={petite ? 'h-12 w-20' : 'h-14 w-24 sm:h-[4.5rem] sm:w-28'} />
      <p className="mt-auto font-display leading-none">
        <span className={`tracking-tight ${petite ? 'text-[2.2rem]' : 'text-[2.4rem] sm:text-[2.9rem]'}`}>{dureeDe(exercice)}</span>
        <span className={`ml-1 opacity-70 ${petite ? 'text-[0.95rem]' : 'text-[1rem]'}`}>min</span>
      </p>
      <h3 className={`leading-tight font-semibold ${petite ? 'mt-2 text-[1rem]' : 'mt-2 text-[1.02rem] sm:text-[1.1rem]'}`} style={{ color: t.encre }}>
        {typo(exercice.titre)}
      </h3>
      <p className={`font-medium opacity-70 ${petite ? 'mt-1 text-[0.82rem]' : 'mt-1 text-[0.85rem]'}`}>{detail ?? besoinDe(exercice.type).libelle}</p>
    </Link>
  );
}

// Outil en ligne, comme sur une carte de café : ce qu'on va faire (petite animation), le nom, la durée en grand. À placer dans un <li>.
export function LigneOutil({ exercice, detail, ...reste }) {
  const t = themeDe(exercice.rubrique?.slug);
  return (
    <Link to={lienOutil(exercice.slug, exercice.choix)} {...reste} className="ligne group grid grid-cols-[4.25rem_1fr_auto] items-center gap-x-4 border-t border-line py-4 sm:grid-cols-[5.5rem_1fr_auto_auto] sm:gap-x-6 sm:py-5">
      <span className="flex h-[3.25rem] items-center justify-center rounded-[10px] transition-transform duration-500 ease-(--ease-out) group-hover:scale-[1.04] nuit:brightness-[0.9] sm:h-16" style={{ background: t.teinte }} aria-hidden="true">
        <MotifOutil type={exercice.type} couleur={t.encre} accent={t.accent === t.encre ? '#f2b33d' : t.accent} className="h-9 w-14 sm:h-11 sm:w-[4.25rem]" />
      </span>
      <span className="grid gap-0.5">
        <span className="text-[1.05rem] leading-snug font-semibold text-balance text-ink sm:text-[1.15rem]">{typo(exercice.titre)}</span>
        <span className="text-[0.9rem] text-ink-soft">{detail ?? besoinDe(exercice.type).libelle}</span>
      </span>
      <span className="font-display text-[1.7rem] leading-none text-ink sm:text-[2.1rem]">
        {dureeDe(exercice)}
        <span className="ml-1 font-sans text-[0.85rem] text-ink-faint">min</span>
      </span>
      <ArrowRight size={19} className="hidden text-ink-faint transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-ink sm:block" aria-hidden="true" />
    </Link>
  );
}

// Note : un papier de couleur, posé à plat, pour ce qu'il faut retenir.
export function NoteEpinglee({ fond, encre, as: Balise = 'figure', className = '', children }) {
  return (
    <Balise className={`rounded-(--radius-card) px-7 py-7 ${className}`} style={{ background: fond, color: encre }}>
      {children}
    </Balise>
  );
}

const COULEURS_RUBAN = ['#f2b33d', '#16735a', '#f2b33d', '#c2412a', '#f2b33d', '#2b3990'];
const INCLINAISONS = ['-1.4deg', '1deg', '-0.6deg', '1.6deg', '-1deg', '0.7deg'];
const PAPIER_NEUTRE = { teinte: '#fffaf0', encre: '#161a2e' };

// Témoignage : un mot épinglé au mur, sur le papier de son thème, légèrement incliné et tenu par un ruban tissé.
// `neutre` pose la note sur un papier crème, pour alterner quand toutes les notes sont du même thème.
export function Temoignage({ temoignage, slug, rang = 0, neutre = false, className = '' }) {
  const r = temoignage.rubrique;
  const t = neutre ? PAPIER_NEUTRE : themeDe(r?.slug ?? slug);
  return (
    <figure
      className={`relative rounded-[6px] px-7 pt-10 pb-7 shadow-[0_18px_40px_-28px_rgb(20_26_74/0.6)] transition-transform duration-500 hover:rotate-0 nuit:brightness-[0.92] ${className}`}
      style={{ background: t.teinte, color: t.encre, rotate: INCLINAISONS[rang % INCLINAISONS.length] }}
    >
      <span className="absolute -top-3 left-1/2 flex h-6 w-24 -translate-x-1/2 -rotate-3 overflow-hidden opacity-90" aria-hidden="true">
        {COULEURS_RUBAN.map((c, j) => (
          <span key={j} className="flex-1" style={{ background: c }} />
        ))}
      </span>
      <blockquote className="font-quote text-[clamp(1.35rem,2vw,1.6rem)] leading-[1.25]">«&nbsp;{typo(temoignage.citation)}&nbsp;»</blockquote>
      {(temoignage.auteurLibelle || r) && (
        <figcaption className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] opacity-80">
          {temoignage.auteurLibelle && <strong className="font-semibold">{temoignage.auteurLibelle}</strong>}
          {r && (
            <Link to={`/rubriques/${r.slug}`} className="underline underline-offset-4">
              {r.nom}
            </Link>
          )}
        </figcaption>
      )}
    </figure>
  );
}

// Apparition au défilement : le bloc monte doucement quand il entre à l'écran, une seule fois. `retard` en ms pour décaler des voisins.
export function Apparait({ as: Balise = 'div', retard = 0, className = '', children, ...reste }) {
  const ref = useRef(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setVu(true);
      return undefined;
    }
    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (!entree.isIntersecting) return;
        setVu(true);
        observateur.disconnect();
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );
    observateur.observe(el);
    return () => observateur.disconnect();
  }, []);
  return (
    <Balise ref={ref} className={`apparait ${vu ? 'vu' : ''} ${className}`} style={retard ? { '--retard': `${retard}ms` } : undefined} {...reste}>
      {children}
    </Balise>
  );
}

// Bouton « Garder pour plus tard » : gardé sur ce téléphone, et recopié dans le compte s'il y en a un.
export function BoutonFavori({ type, slug, titre, className = '' }) {
  const actif = useEstFavori(type, slug);
  const Icone = actif ? BookmarkCheck : Bookmark;

  // Ajoute ou retire le favori, sans compte obligatoire.
  function basculer() {
    basculerFavori({ type, slug, titre });
  }

  return (
    <button type="button" className={`btn btn-contour btn-sm ${className}`} aria-pressed={actif} aria-label={actif ? 'Gardé dans Mon espace, retirer' : 'Garder pour plus tard dans Mon espace'} onClick={basculer}>
      <Icone size={17} aria-hidden="true" className={actif ? 'text-palm' : ''} />
      {actif ? 'Gardé' : 'Garder'}
    </button>
  );
}

/* ───────────── Fenêtre modale ───────────── */

const FOCUSABLES = 'a[href],button:not([disabled]),textarea,input:not([disabled]),select,[tabindex]:not([tabindex="-1"])';

/*
 * Fenêtre modale accessible : focus piégé, Échap, clic sur le voile, défilement bloqué,
 * focus rendu à l'élément d'origine à la fermeture. Sur mobile, elle monte depuis le bas.
 * `volet` : un panneau illustré à gauche du contenu, sur ordinateur seulement.
 */
export function Modale({ ouvert, onFermer, titre, label, children, largeur = 'max-w-[560px]', ton = 'clair', volet = null }) {
  const panneau = useRef(null);
  const idTitre = useId();

  useEffect(() => {
    if (!ouvert) return undefined;
    const precedent = document.activeElement;
    document.body.classList.add('no-scroll');
    const premier = panneau.current?.querySelector('[autofocus]') ?? panneau.current?.querySelector(FOCUSABLES);
    premier?.focus();
    // Gère Échap et la boucle de tabulation dans la fenêtre.
    const surTouche = (event) => {
      if (event.key === 'Escape') onFermer();
      if (event.key !== 'Tab' || !panneau.current) return;
      const elements = [...panneau.current.querySelectorAll(FOCUSABLES)];
      if (elements.length === 0) return;
      const [a, z] = [elements[0], elements[elements.length - 1]];
      if (event.shiftKey && document.activeElement === a) {
        event.preventDefault();
        z.focus();
      } else if (!event.shiftKey && document.activeElement === z) {
        event.preventDefault();
        a.focus();
      }
    };
    document.addEventListener('keydown', surTouche);
    return () => {
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', surTouche);
      precedent?.focus?.();
    };
  }, [ouvert, onFermer]);

  if (!ouvert) return null;
  const tons = { clair: 'bg-surface text-ink', sombre: 'bg-indigo-deep text-white' };
  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-[rgb(8_10_28/0.55)] backdrop-blur-[2px] animate-fondu sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div
        ref={panneau}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titre ? idTitre : undefined}
        aria-label={titre ? undefined : label}
        className={`relative flex max-h-[92dvh] w-full overflow-hidden rounded-t-(--radius-panel) shadow-lift animate-lever sm:rounded-(--radius-panel) ${largeur} ${tons[ton]}`}
      >
        {volet && <div className="hidden w-[41%] shrink-0 md:block">{volet}</div>}
        <div className="min-w-0 flex-1 overflow-y-auto p-6 sm:p-9">
          {titre && (
            <h2 id={idTitre} className="mb-5 pr-12 text-[1.7rem]" style={ton === 'sombre' ? { color: '#fff' } : undefined}>
              {titre}
            </h2>
          )}
          {children}
        </div>
        <button type="button" onClick={onFermer} aria-label="Fermer" className={`btn-icone absolute top-4 right-4 ${ton === 'sombre' ? 'text-white hover:bg-white/10' : ''}`}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>,
    document.body,
  );
}
