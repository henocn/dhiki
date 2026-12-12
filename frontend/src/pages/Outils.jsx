import { Link } from 'react-router';
import { Apparait, EtatErreur, EtatVide, LigneOutil } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { BESOINS, besoinDe } from '../lib/themes.js';

// Page « Outils » : tous les exercices sur un seul écran, rangés par besoin (m'apaiser d'abord).
export default function Outils() {
  const { data: exercices, error, loading, reload } = useApi('/exercices');
  const groupes = BESOINS.map((b) => ({ ...b, outils: (exercices ?? []).filter((e) => besoinDe(e.type).id === b.id) })).filter((g) => g.outils.length > 0);

  return (
    <section className="conteneur pt-10 sm:pt-16" aria-labelledby="outils-titre">
      <h1 id="outils-titre" className="titre-page max-w-[17ch]">
        De quoi <span className="whitespace-nowrap">as-tu</span> besoin, là, maintenant&nbsp;?
      </h1>
      <p className="intro-section mt-4">Des exercices courts, guidés pas à pas.</p>

      <div className="mt-10 sm:mt-14">
        {loading && !exercices && (
          <div className="grid gap-3" role="status" aria-label="Chargement">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="squelette h-[4.5rem]" />
            ))}
          </div>
        )}
        {error && <EtatErreur error={error} onRetry={reload} />}
        {exercices?.length === 0 && (
          <EtatVide titre="Les outils arrivent bientôt." texte="En attendant, les lectures des thèmes peuvent déjà t’aider.">
            <Link to="/explorer" className="btn btn-indigo">
              Explorer les thèmes
            </Link>
          </EtatVide>
        )}
        {groupes.map((g, i) => (
          <Apparait key={g.id} as="section" className={`grid gap-x-16 gap-y-4 lg:grid-cols-[1fr_1.7fr] ${i > 0 ? 'mt-12 sm:mt-16' : ''}`} aria-labelledby={`besoin-${g.id}`}>
            <div className="lg:sticky lg:top-28 lg:self-start lg:pt-4">
              <h2 id={`besoin-${g.id}`} className="titre-section">
                {g.libelle}
              </h2>
              <p className="mt-2 text-ink-soft">{g.phrase}</p>
            </div>
            <ul className="border-b border-line">
              {g.outils.map((e) => (
                <li key={e.slug}>
                  <LigneOutil exercice={e} detail={e.rubrique?.nom ?? ''} />
                </li>
              ))}
            </ul>
          </Apparait>
        ))}
      </div>
    </section>
  );
}
