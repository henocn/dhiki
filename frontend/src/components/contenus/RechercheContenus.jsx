import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api.js';
import { themeDe } from '../../lib/themes.js';
import Embleme from '../illustrations/Emblemes.jsx';
import MotifOutil from '../illustrations/MotifOutil.jsx';
import { Chargement, EtatErreur } from '../ui.jsx';

/*
 * Recherche intégrée à une page (Explorer, page introuvable) : champ large, suggestions,
 * résultats regroupés (thèmes, lectures, outils) affichés juste en dessous.
 * La requête part 250 ms après la dernière frappe ; les requêtes périmées sont annulées.
 */
export default function RechercheContenus({ suggestions = [], placeholder = 'Stress, sommeil, examens, colère…', autoFocus = false, className = '' }) {
  const [q, setQ] = useState('');
  const [etat, setEtat] = useState({ resultats: null, erreur: null, chargement: false });
  const [essai, setEssai] = useState(0);
  const champ = useRef(null);
  const idChamp = useId();
  const terme = q.trim();

  useEffect(() => {
    if (terme.length < 2) {
      setEtat({ resultats: null, erreur: null, chargement: false });
      return undefined;
    }
    const controleur = new AbortController();
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    const minuteur = setTimeout(() => {
      api(`/recherche?q=${encodeURIComponent(terme)}`, { signal: controleur.signal })
        .then((resultats) => setEtat({ resultats, erreur: null, chargement: false }))
        .catch((erreur) => erreur.name !== 'AbortError' && setEtat({ resultats: null, erreur, chargement: false }));
    }, 250);
    return () => {
      clearTimeout(minuteur);
      controleur.abort();
    };
  }, [terme, essai]);

  // Remplit le champ avec une suggestion et y replace le focus.
  function suggerer(mot) {
    setQ(mot);
    champ.current?.focus();
  }

  const { resultats, erreur, chargement } = etat;
  const total = resultats ? resultats.rubriques.length + resultats.articles.length + resultats.exercices.length : 0;

  return (
    <div className={className}>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
        <label htmlFor={idChamp} className="sr-only">
          Rechercher une lecture, un thème ou un outil
        </label>
        <Search size={22} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
        <input
          ref={champ}
          id={idChamp}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setQ('')}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={60}
          className="h-16 w-full rounded-full border border-line bg-surface pr-14 pl-14 text-[1.1rem] text-ink shadow-soft transition-colors placeholder:text-ink-faint focus:border-indigo focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => suggerer('')} className="btn-icone absolute top-1/2 right-2.5 -translate-y-1/2" aria-label="Effacer la recherche">
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </form>

      {suggestions.length > 0 && terme.length < 2 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[0.95rem] text-ink-soft">Par exemple</span>
          {suggestions.map((mot) => (
            <button key={mot} type="button" className="puce min-h-10 px-3.5 text-[0.92rem]" onClick={() => suggerer(mot)}>
              {mot}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {resultats && (total ? `${total} résultat${total > 1 ? 's' : ''} pour ${terme}` : `Aucun résultat pour ${terme}`)}
      </div>

      {terme.length >= 2 && (
        <div className="mt-4 rounded-(--radius-card) border border-line bg-surface p-3 shadow-soft sm:p-4">
          {chargement && !resultats && <Chargement lignes={3} className="p-3" />}
          {erreur && <EtatErreur error={erreur} onRetry={() => setEssai((n) => n + 1)} />}
          {resultats && total === 0 && (
            <div className="grid justify-items-start gap-3 p-3">
              <p className="font-semibold">Rien trouvé pour « {terme} ».</p>
              <p className="text-ink-soft">Essaie un mot plus simple, comme « stress » ou « dormir ». Ou pose directement ta question à un·e professionnel·le.</p>
              <Link to="/questions" className="btn btn-contour btn-sm">
                Poser ma question
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
          {resultats && total > 0 && <Resultats resultats={resultats} />}
        </div>
      )}
    </div>
  );
}

// Résultats regroupés : thèmes en étiquettes colorées, puis lectures et outils en lignes.
function Resultats({ resultats }) {
  return (
    <div className="grid gap-4">
      {resultats.rubriques.length > 0 && (
        <div className="px-2 pt-1">
          <p className="mb-2 text-[0.88rem] font-semibold text-ink-soft">Thèmes</p>
          <div className="flex flex-wrap gap-2">
            {resultats.rubriques.map((r) => {
              const t = themeDe(r.slug);
              return (
                <Link key={r.slug} to={`/rubriques/${r.slug}`} className="etiquette min-h-11 px-4 text-[0.95rem] transition-transform hover:-translate-y-0.5" style={{ background: t.teinte, color: t.encre }}>
                  {r.nom}
                </Link>
              );
            })}
          </div>
        </div>
      )}
      <Groupe titre="Lectures" elements={resultats.articles.map((a) => ({ cle: a.slug, to: `/articles/${a.slug}`, libelle: a.titre, detail: a.rubrique?.nom, vignette: <VignetteTheme slug={a.rubrique?.slug} /> }))} />
      <Groupe titre="Outils" elements={resultats.exercices.map((e) => ({ cle: e.slug, to: `/exercices/${e.slug}`, libelle: e.titre, detail: e.meta, vignette: <MotifOutil type={e.type} couleur="var(--ink)" accent="var(--gold)" className="h-7 w-11 shrink-0" /> }))} />
    </div>
  );
}

// Mini-affiche du thème d'une lecture : son papier et son emblème.
function VignetteTheme({ slug }) {
  const t = themeDe(slug);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg" style={{ background: t.teinte }} aria-hidden="true">
      <Embleme slug={slug} className="w-8" />
    </span>
  );
}

// Liste d'un groupe de résultats (lectures ou outils), chaque ligne avec sa vignette.
function Groupe({ titre, elements }) {
  if (elements.length === 0) return null;
  return (
    <div>
      <p className="mb-1 px-2 text-[0.88rem] font-semibold text-ink-soft">{titre}</p>
      <ul className="grid">
        {elements.map((el) => (
          <li key={el.cle}>
            <Link to={el.to} className="group flex min-h-12 items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
              {el.vignette}
              <span className="grow">
                <span className="block leading-snug font-semibold">{el.libelle}</span>
                {el.detail && <span className="block text-[0.88rem] text-ink-soft">{el.detail}</span>}
              </span>
              <ArrowRight size={17} className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
