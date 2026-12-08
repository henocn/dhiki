import { Newspaper, Plus, Search, Star, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useToasts } from '../../components/Toasts.jsx';
import { api, messageErreur, query } from '../api.js';
import { Erreur, Filtres, PastilleStatut, SqueletteListe, Vide, VoirPlus } from '../composants.jsx';
import { useTitre } from '../contextes.jsx';
import { useDonnees, useListe, useMaintenant, useParametre, useRaccourcis, useRetarde } from '../hooks.js';
import { BASE, chiffre, ilYa } from '../outils.js';

const FILTRES = [
  { valeur: 'actifs', libelle: 'Tous' },
  { valeur: 'brouillon', libelle: 'Brouillons' },
  { valeur: 'relecture', libelle: 'À relire' },
  { valeur: 'publie', libelle: 'En ligne' },
  { valeur: 'archive', libelle: 'Archivés' },
];

// Bouton étoile « Mettre en avant sur l'accueil ».
function BoutonVedette({ article, onBasculer }) {
  const actif = article.enVedette;
  return (
    <button
      type="button"
      onClick={() => onBasculer(article)}
      aria-pressed={actif}
      aria-label={actif ? `Ne plus mettre en avant « ${article.titre} »` : `Mettre en avant « ${article.titre} » sur l’accueil`}
      title={actif ? 'Mis en avant sur l’accueil' : 'Mettre en avant sur l’accueil'}
      className="btn-icone shrink-0"
    >
      <Star size={20} aria-hidden="true" className={actif ? 'fill-gold text-gold' : 'text-ink-faint'} />
    </button>
  );
}

// Liste des articles : recherche, filtres et accès à l'éditeur.
export default function Articles() {
  useTitre('Articles');
  const { notifier } = useToasts();
  const navigate = useNavigate();
  const maintenant = useMaintenant(60_000);
  const [statut, setStatut] = useParametre('statut', 'actifs');
  const [rubrique, setRubrique] = useParametre('rubrique', '');
  const [q, setQ] = useParametre('q', '');
  const [saisie, setSaisie] = useState(q);
  const recherche = useRetarde(saisie.trim(), 350);
  const champRecherche = useRef(null);
  const rubriques = useDonnees('/rubriques');
  const liste = useListe(`/articles${query({ statut, rubrique, q })}`);

  useEffect(() => {
    if (recherche !== q) setQ(recherche);
  }, [recherche, q, setQ]);

  useRaccourcis({ '/': () => champRecherche.current?.focus() });

  // Met en avant (ou plus) un article, avec « Annuler ».
  const basculerVedette = useCallback(
    async (article, { annulation = false } = {}) => {
      const valeur = !article.enVedette;
      liste.remplacer({ ...article, enVedette: valeur });
      try {
        const maj = await api.patch(`/articles/${article.id}`, { enVedette: valeur });
        liste.remplacer(maj);
        if (!annulation) {
          notifier(valeur ? 'Mis en avant sur l’accueil' : 'Retiré de l’accueil', {
            action: { libelle: 'Annuler', faire: () => basculerVedette(maj, { annulation: true }) },
          });
        }
      } catch (erreur) {
        liste.remplacer(article);
        notifier(messageErreur(erreur), { erreur: true });
      }
    },
    [liste, notifier],
  );

  const items = liste.items;
  const filtre = Boolean(q || rubrique || statut !== 'actifs');

  return (
    <div>
      <div className="mb-5 grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-faint" />
            <input
              ref={champRecherche}
              type="search"
              className="saisie pl-11"
              placeholder="Chercher un article par son titre"
              aria-label="Chercher un article par son titre"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              maxLength={60}
            />
          </div>
          <select className="saisie w-auto min-w-[200px]" aria-label="Filtrer par rubrique" value={rubrique} onChange={(e) => setRubrique(e.target.value)}>
            <option value="">Toutes les rubriques</option>
            {(rubriques.data ?? []).map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.nom}
              </option>
            ))}
          </select>
          <Link to={`${BASE}/articles/nouveau`} className="btn btn-indigo">
            <Plus size={19} aria-hidden="true" />
            Nouvel article
          </Link>
        </div>
        <Filtres label="Filtrer par statut" options={FILTRES} valeur={statut} onChange={setStatut} />
      </div>

      {items === null ? (
        liste.erreur ? (
          <Erreur erreur={liste.erreur} onReessayer={liste.recharger} />
        ) : (
          <SqueletteListe lignes={6} hauteur="h-16" />
        )
      ) : items.length === 0 ? (
        filtre ? (
          <Vide icone={Search} ton="indigo" titre="Aucun article ne correspond" texte={q ? `Rien pour « ${q} » avec ces filtres.` : 'Essaie un autre filtre.'}>
            <button
              type="button"
              className="btn btn-contour btn-sm"
              onClick={() => {
                setSaisie('');
                navigate(`${BASE}/articles`, { replace: true });
              }}
            >
              <X size={16} aria-hidden="true" />
              Effacer les filtres
            </button>
          </Vide>
        ) : (
          <Vide icone={Newspaper} ton="indigo" titre="Pas encore d’article" texte="Écris le premier : il restera en brouillon tant que tu ne le publies pas.">
            <Link to={`${BASE}/articles/nouveau`} className="btn btn-indigo btn-sm">
              <Plus size={17} aria-hidden="true" />
              Écrire un article
            </Link>
          </Vide>
        )
      ) : (
        <div className="grid gap-3">
          <p className="text-[0.88rem] text-ink-soft" aria-live="polite">
            {liste.total} {liste.total > 1 ? 'articles' : 'article'}, les derniers modifiés d’abord
          </p>
          <ul className="carte divide-y divide-line overflow-hidden">
            {items.map((a) => (
              <li key={a.id} className="flex items-center gap-2 pr-2 transition-colors hover:bg-surface-2 sm:pr-3">
                <Link to={`${BASE}/articles/${a.id}`} className="flex min-w-0 flex-1 flex-col gap-1.5 py-4 pl-4 sm:flex-row sm:items-center sm:gap-4 sm:pl-5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{a.titre}</span>
                    <span className="block truncate text-[0.86rem] text-ink-soft">
                      {[a.rubrique?.nom, `modifié ${ilYa(a.modifieLe, maintenant)}`, a.auteur?.nom].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    {a.statut === 'publie' && <span className="hidden text-[0.85rem] text-ink-faint md:inline">{chiffre(a.nbLectures)} lectures</span>}
                    <PastilleStatut type="article" statut={a.statut} />
                  </span>
                </Link>
                {a.statut !== 'archive' && <BoutonVedette article={a} onBasculer={basculerVedette} />}
              </li>
            ))}
          </ul>
          <VoirPlus liste={liste} mot="article" />
        </div>
      )}
    </div>
  );
}
