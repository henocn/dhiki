import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { CarteOutil, EtatErreur, EtatVide, FilKente } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { BESOINS, besoinDe } from '../lib/themes.js';

// Exercice réservé aux moments de crise : proposé à part, jamais mélangé à la liste.
const SLUG_URGENCE = 'respiration-urgence';

// Page « Outils » : tous les exercices rangés par besoin, avec un filtre.
export default function Outils() {
  const [params, setParams] = useSearchParams();
  const { data: exercices, error, loading, reload } = useApi('/exercices');
  const filtre = BESOINS.some((b) => b.id === params.get('besoin')) ? params.get('besoin') : null;

  const groupes = BESOINS.map((b) => ({ ...b, exercices: (exercices ?? []).filter((e) => e.slug !== SLUG_URGENCE && besoinDe(e.type).id === b.id) })).filter((g) => g.exercices.length > 0);
  const visibles = filtre ? groupes.filter((g) => g.id === filtre) : groupes;

  // Applique (ou retire) un filtre par besoin, gardé dans l'URL.
  function filtrer(id) {
    setParams(id ? { besoin: id } : {}, { replace: true, preventScrollReset: true });
  }

  return (
    <>
      <EnTete />

      <nav aria-label="Filtrer par besoin" className="sticky top-(--hauteur-entete) z-[90] border-y border-line bg-paper/90 backdrop-blur-xl">
        <ul className="masquer-defilement conteneur flex gap-7 overflow-x-auto sm:gap-9">
          <li className="shrink-0">
            <Onglet actif={!filtre} onClick={() => filtrer(null)}>
              Tout voir
            </Onglet>
          </li>
          {(groupes.length ? groupes : BESOINS).map((b) => (
            <li key={b.id} className="shrink-0">
              <Onglet actif={filtre === b.id} onClick={() => filtrer(filtre === b.id ? null : b.id)} nombre={b.exercices?.length}>
                {b.libelle}
              </Onglet>
            </li>
          ))}
        </ul>
      </nav>

      <div className="conteneur pt-12 sm:pt-16">
        {loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Chargement">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="squelette h-[17rem] rounded-(--radius-panel)" />
            ))}
          </div>
        )}
        {error && <EtatErreur error={error} onRetry={reload} />}
        {exercices && groupes.length === 0 && (
          <EtatVide titre="Les outils arrivent bientôt." texte="En attendant, les lectures des thèmes peuvent déjà t’aider.">
            <Link to="/explorer" className="btn btn-indigo">
              Explorer les thèmes
            </Link>
          </EtatVide>
        )}
        <div className="grid gap-16 sm:gap-24">
          {visibles.map((g) => (
            <section key={g.id} aria-labelledby={`besoin-${g.id}`}>
              <div className="mb-7 grid gap-x-8 gap-y-1 sm:grid-cols-[auto_1fr] sm:items-baseline">
                <h2 id={`besoin-${g.id}`} className="text-[clamp(1.9rem,3.4vw,2.6rem)] font-semibold">
                  {g.libelle}
                </h2>
                <p className="text-[1.05rem] text-ink-soft">
                  {g.phrase} · {g.exercices.length} outil{g.exercices.length > 1 ? 's' : ''}
                </p>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {g.exercices.map((e) => (
                  <li key={e.slug}>
                    <CarteOutil exercice={e} detail={e.rubrique?.nom} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {filtre && visibles.length > 0 && (
          <button type="button" className="lien mt-12 inline-flex min-h-11 items-center gap-2" onClick={() => filtrer(null)}>
            Voir tous les outils
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </>
  );
}

// En-tête : la question posée en grand.
function EnTete() {
  return (
    <section className="conteneur pt-12 pb-14 sm:pt-20 sm:pb-20" aria-labelledby="outils-titre">
      <div>
        <h1 id="outils-titre" className="max-w-[15ch] text-[clamp(2.5rem,5.6vw,4.3rem)] leading-[1.04] font-semibold tracking-[-0.025em]">
          De quoi <span className="whitespace-nowrap">as-tu</span> besoin, là, maintenant&nbsp;?
        </h1>
        <p className="intro-section mt-6">Des exercices courts, guidés pas à pas. Pas de compte, rien à installer. Choisis selon ce que tu ressens, pas selon la technique.</p>
      </div>
    </section>
  );
}

// Onglet texte du filtre : le besoin, son nombre d'outils, et un fil kente sous l'onglet actif.
function Onglet({ actif, onClick, nombre, children }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={`group relative flex min-h-14 cursor-pointer items-center gap-1.5 text-[1rem] font-medium whitespace-nowrap transition-colors ${actif ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
    >
      {children}
      {nombre != null && <span className="text-[0.82rem] text-ink-faint">{nombre}</span>}
      <FilKente actif={actif} className="absolute inset-x-0 bottom-2.5" />
    </button>
  );
}

