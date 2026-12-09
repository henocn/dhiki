import { BookOpen, Compass, CornerDownLeft, Search, Wind } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { api } from '../../lib/api.js';
import { RESPIRER_CALME } from '../../lib/outils.js';

const RACCOURCIS = [
  { libelle: 'Faire le point (2 min)', to: '/faire-le-point', icone: Compass },
  { libelle: 'Respirer pour me calmer', to: RESPIRER_CALME, icone: Wind },
  { libelle: 'Poser une question confidentielle', to: '/questions', icone: BookOpen },
  { libelle: 'Trouver de l’aide', to: '/aide', icone: Compass },
];

/*
 * Palette de recherche (Ctrl/⌘ + K) : thèmes, lectures et outils.
 * Flèches haut/bas pour naviguer, Entrée pour ouvrir.
 */
export default function Recherche({ ouvert, onFermer }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [resultats, setResultats] = useState(null);
  const [actif, setActif] = useState(0);
  const champ = useRef(null);

  useEffect(() => {
    if (!ouvert) return undefined;
    setQ('');
    setResultats(null);
    setActif(0);
    document.body.classList.add('no-scroll');
    setTimeout(() => champ.current?.focus(), 10);
    return () => document.body.classList.remove('no-scroll');
  }, [ouvert]);

  useEffect(() => {
    const terme = q.trim();
    if (terme.length < 2) {
      setResultats(null);
      return undefined;
    }
    const controleur = new AbortController();
    const minuteur = setTimeout(() => {
      api(`/recherche?q=${encodeURIComponent(terme)}`, { signal: controleur.signal })
        .then((data) => {
          setResultats(data);
          setActif(0);
        })
        .catch((e) => e.name !== 'AbortError' && setResultats({ rubriques: [], articles: [], exercices: [] }));
    }, 180);
    return () => {
      clearTimeout(minuteur);
      controleur.abort();
    };
  }, [q]);

  const elements = useMemo(() => {
    if (!resultats) return RACCOURCIS.map((r) => ({ ...r, groupe: 'Raccourcis' }));
    return [
      ...(resultats.rubriques ?? []).map((r) => ({ libelle: r.nom, to: `/rubriques/${r.slug}`, icone: Compass, groupe: 'Thèmes' })),
      ...(resultats.articles ?? []).map((a) => ({ libelle: a.titre, detail: a.rubrique?.nom, to: `/articles/${a.slug}`, icone: BookOpen, groupe: 'Lectures' })),
      ...(resultats.exercices ?? []).map((e) => ({ libelle: e.titre, detail: e.meta, to: `/exercices/${e.slug}`, icone: Wind, groupe: 'Outils' })),
    ];
  }, [resultats]);

  if (!ouvert) return null;

  // Ouvre un résultat et ferme la palette.
  function ouvrir(element) {
    onFermer();
    navigate(element.to);
  }

  // Navigation au clavier dans la liste.
  function surTouche(event) {
    if (event.key === 'Escape') onFermer();
    else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActif((a) => Math.min(a + 1, elements.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActif((a) => Math.max(a - 1, 0));
    } else if (event.key === 'Enter' && elements[actif]) ouvrir(elements[actif]);
  }

  let groupePrecedent = null;
  return createPortal(
    <div className="fixed inset-0 z-[350] flex items-start justify-center bg-[rgb(8_10_28/0.5)] px-4 pt-[10vh] animate-fondu" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div role="dialog" aria-modal="true" aria-label="Rechercher" className="w-full max-w-[620px] overflow-hidden rounded-3xl bg-surface shadow-lift animate-lever">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={20} className="shrink-0 text-ink-faint" aria-hidden="true" />
          <input
            ref={champ}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={surTouche}
            placeholder="Stress, sommeil, examens, rupture…"
            aria-label="Que cherches-tu ?"
            className="h-16 w-full bg-transparent text-[1.1rem] text-ink outline-none placeholder:text-ink-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="recherche-liste"
            aria-activedescendant={elements[actif] ? `recherche-${actif}` : undefined}
          />
          <kbd className="hidden rounded-md border border-line px-2 py-0.5 text-[0.75rem] text-ink-faint sm:block">Échap</kbd>
        </div>
        <ul id="recherche-liste" role="listbox" className="max-h-[56vh] overflow-y-auto p-2">
          {resultats && elements.length === 0 && <li className="px-4 py-8 text-center text-ink-soft">Rien trouvé pour « {q} ». Essaie un autre mot, ou pose ta question.</li>}
          {elements.map((el, i) => {
            const titreGroupe = el.groupe !== groupePrecedent ? el.groupe : null;
            groupePrecedent = el.groupe;
            const Icone = el.icone;
            return (
              <li key={`${el.to}-${i}`} role="presentation">
                {titreGroupe && <p className="px-3 pt-3 pb-1 text-[0.8rem] font-semibold text-ink-faint">{titreGroupe}</p>}
                <button
                  id={`recherche-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === actif}
                  onMouseEnter={() => setActif(i)}
                  onClick={() => ouvrir(el)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${i === actif ? 'bg-surface-2' : ''}`}
                >
                  <Icone size={18} className="shrink-0 text-indigo" aria-hidden="true" />
                  <span className="grow">
                    <span className="block font-semibold">{el.libelle}</span>
                    {el.detail && <span className="block text-[0.88rem] text-ink-soft">{el.detail}</span>}
                  </span>
                  {i === actif && <CornerDownLeft size={16} className="text-ink-faint" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
