import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { MYTHES } from '../../content/mythes.js';
import { FilKente } from '../../components/ui.jsx';

/*
 * « Mythe ou réalité ? » : une idée reçue à la fois, en grand. On choisit, la réponse vient se poser dessous.
 * Pas de score, pas de mauvaise réponse humiliante : juste une explication.
 */
export default function MytheRealite() {
  const [index, setIndex] = useState(0);
  const [choix, setChoix] = useState(null);
  const carte = MYTHES[index];
  const revele = choix !== null;
  const juste = choix === carte.reponse;
  const derniere = index === MYTHES.length - 1;

  // Passe à l'idée reçue suivante (boucle à la fin).
  function suivante() {
    setChoix(null);
    setIndex((i) => (i + 1) % MYTHES.length);
  }

  return (
    <section className="section bg-surface-2" aria-labelledby="mythes-titre">
      <div className="conteneur">
        <div className="mx-auto grid max-w-[860px] justify-items-center text-center">
          <p className="flex items-center gap-3 text-[0.98rem] text-ink-soft">
            <span id="mythes-titre" role="heading" aria-level="2" className="font-semibold text-ink">
              Mythe ou réalité&nbsp;?
            </span>
            <span aria-label={`Idée reçue ${index + 1} sur ${MYTHES.length}`}>
              {index + 1} sur {MYTHES.length}
            </span>
          </p>
          <FilKente className="mt-4 w-14" />

          <p key={index} className="mt-8 animate-fondu font-quote text-[clamp(1.9rem,4.4vw,3.4rem)] leading-[1.12] tracking-[-0.02em] text-balance text-ink italic">
            «&nbsp;{carte.affirmation}&nbsp;»
          </p>

          <div className="mt-8 flex gap-3" role="group" aria-label="Ta réponse">
            {[
              ['mythe', 'Mythe'],
              ['realite', 'Réalité'],
            ].map(([valeur, libelle]) => (
              <button
                key={valeur}
                type="button"
                aria-pressed={choix === valeur}
                aria-disabled={revele}
                onClick={() => !revele && setChoix(valeur)}
                className={`btn min-w-[8.5rem] ${choix === valeur ? 'bg-ink text-paper' : 'btn-contour'} ${revele ? 'pointer-events-none' : ''} ${revele && choix !== valeur ? 'opacity-35' : ''}`}
              >
                {libelle}
              </button>
            ))}
          </div>

          {/* La réponse se déplie sous la phrase, sans rien remplacer */}
          <div className={`grid w-full transition-[grid-template-rows] duration-700 ease-(--ease-out) motion-reduce:transition-none ${revele ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} aria-live="polite">
            <div className="overflow-hidden">
              {revele && (
                <div className="grid animate-fondu justify-items-center pt-9">
                  <p className="font-display text-[1.5rem] leading-tight">
                    <span className={carte.reponse === 'realite' ? 'text-palm' : 'text-clay'}>{carte.reponse === 'realite' ? 'C’est une réalité.' : 'C’est un mythe.'}</span>{' '}
                    <span className="text-ink-soft">{juste ? 'Tu avais vu juste.' : 'Beaucoup de gens le pensent aussi.'}</span>
                  </p>
                  <p className="mt-3 max-w-[58ch] text-[1.0625rem] leading-relaxed text-ink">{carte.explication}</p>
                  <button type="button" className="group mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-ink underline decoration-ink/25 decoration-2 underline-offset-[6px] transition-colors hover:decoration-ink" onClick={suivante}>
                    {derniere && <RotateCcw size={17} aria-hidden="true" />}
                    {derniere ? 'Recommencer' : 'Idée reçue suivante'}
                    {!derniere && <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
