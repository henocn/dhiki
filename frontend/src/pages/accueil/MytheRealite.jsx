import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { MYTHES } from '../../content/mythes.js';
import { Motif } from '../../components/illustrations/Tissage.jsx';

/*
 * « Mythe ou réalité ? » : une idée reçue à la fois. On choisit, la carte se retourne, on comprend.
 * Pas de score, pas de mauvaise réponse humiliante : juste une explication.
 */
export default function MytheRealite() {
  const [index, setIndex] = useState(0);
  const [choix, setChoix] = useState(null);
  const carte = MYTHES[index];
  const revele = choix !== null;
  const juste = choix === carte.reponse;

  // Passe à l'idée reçue suivante (boucle à la fin).
  function suivante() {
    setChoix(null);
    setIndex((i) => (i + 1) % MYTHES.length);
  }

  return (
    <section className="bg-gold py-20 text-[#161a2e] sm:py-28" aria-labelledby="mythes-titre">
      <div className="conteneur grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <h2 id="mythes-titre" className="titre-section" style={{ color: '#161a2e' }}>
            Mythe ou réalité&nbsp;?
          </h2>
          <p className="mt-4 max-w-[42ch] text-[1.125rem] text-[#3a2a08]">
            On entend beaucoup de choses sur la santé mentale, à la maison, à l’école, sur les réseaux. Démêlons le vrai du faux, une phrase à la fois.
          </p>
          <div className="mt-8 flex gap-1.5" aria-hidden="true">
            {MYTHES.map((_, i) => (
              <span key={i} className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-[#161a2e]' : 'w-2 bg-[#161a2e]/25'}`} />
            ))}
          </div>
        </div>

        <div className="[perspective:1400px]">
          <div
            className="relative min-h-[360px] transition-transform duration-700 ease-(--ease-out) [transform-style:preserve-3d] motion-reduce:transition-none sm:min-h-[320px]"
            style={{ transform: revele ? 'rotateY(180deg)' : 'none' }}
          >
            {/* Recto : l'affirmation */}
            <div className="absolute inset-0 flex flex-col justify-between rounded-(--radius-panel) bg-[#161a2e] p-7 text-white shadow-lift [backface-visibility:hidden] sm:p-9" aria-hidden={revele}>
              <div className="flex items-center justify-between">
                <span className="text-[0.92rem] font-semibold text-white/60">
                  {index + 1} / {MYTHES.length}
                </span>
                <svg viewBox="0 0 64 16" className="h-4 w-16" aria-hidden="true">
                  {['damier', 'losange', 'bandesH', 'chevrons'].map((m, i) => (
                    <g key={m} transform={`translate(${i * 16} 0)`}>
                      <Motif type={m} s={14} fond={i % 2 ? '#f2b33d' : '#2b3990'} trame={i % 2 ? '#2b3990' : '#7cc8bc'} />
                    </g>
                  ))}
                </svg>
              </div>
              <p className="my-6 font-quote text-[clamp(1.9rem,4vw,2.6rem)] leading-[1.15]">« {carte.affirmation} »</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="btn bg-white text-[#161a2e] hover:bg-white/90" onClick={() => setChoix('mythe')} tabIndex={revele ? -1 : 0}>
                  Mythe
                </button>
                <button type="button" className="btn btn-gold" onClick={() => setChoix('realite')} tabIndex={revele ? -1 : 0}>
                  Réalité
                </button>
              </div>
            </div>

            {/* Verso : la réponse expliquée */}
            <div
              className="absolute inset-0 flex flex-col justify-between rounded-(--radius-panel) bg-surface p-7 text-ink shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-9"
              aria-hidden={!revele}
              aria-live="polite"
            >
              <div>
                <p className="flex items-center gap-2 font-display text-[1.6rem] font-bold">
                  <span className={`flex size-9 items-center justify-center rounded-full ${carte.reponse === 'realite' ? 'bg-palm text-white' : 'bg-clay text-white'}`}>
                    {carte.reponse === 'realite' ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
                  </span>
                  {carte.reponse === 'realite' ? 'Réalité.' : 'C’est un mythe.'}
                </p>
                <p className="mt-2 text-[0.98rem] text-ink-soft">{revele && (juste ? 'Tu avais vu juste.' : 'Beaucoup de gens le pensent aussi.')}</p>
                <p className="mt-5 text-[1.15rem] leading-relaxed">{carte.explication}</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className="btn btn-indigo" onClick={suivante} tabIndex={revele ? 0 : -1}>
                  {index === MYTHES.length - 1 ? <RotateCcw size={18} aria-hidden="true" /> : null}
                  {index === MYTHES.length - 1 ? 'Recommencer' : 'Idée reçue suivante'}
                  {index < MYTHES.length - 1 && <ArrowRight size={18} aria-hidden="true" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
