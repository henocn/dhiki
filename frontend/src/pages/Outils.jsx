import { Link } from 'react-router';
import { CarteOutil, EtatErreur, EtatVide } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { BESOINS, besoinDe } from '../lib/themes.js';

// Page « Outils » : tous les exercices sur un seul écran, rangés par besoin (m'apaiser d'abord).
export default function Outils() {
  const { data: exercices, error, loading, reload } = useApi('/exercices');
  const rang = (e) => BESOINS.findIndex((b) => b.id === besoinDe(e.type).id);
  const tries = [...(exercices ?? [])].sort((a, b) => rang(a) - rang(b));

  return (
    <section className="conteneur pt-10 sm:pt-16" aria-labelledby="outils-titre">
      <h1 id="outils-titre" className="titre-page max-w-[17ch]">
        De quoi <span className="whitespace-nowrap">as-tu</span> besoin, là, maintenant&nbsp;?
      </h1>
      <p className="intro-section mt-4">Des exercices courts, guidés pas à pas.</p>

      <div className="mt-8 sm:mt-10">
        {loading && !exercices && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5" role="status" aria-label="Chargement">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="squelette h-[13rem] rounded-(--radius-card) sm:h-[15rem] sm:rounded-(--radius-panel)" />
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
        {tries.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {tries.map((e, i) => (
              <li key={e.slug} className={i === 0 && tries.length % 5 === 4 ? 'lg:col-span-2' : ''}>
                <CarteOutil exercice={e} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
