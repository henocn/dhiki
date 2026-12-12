import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { MYTHES } from '../../content/mythes.js';
import { aleatoire } from '../../components/illustrations/Tissage.jsx';
import { typo } from '../../lib/utils.js';

// Quelques étoiles, placées une fois pour toutes : la section reprend le ciel de nuit de l'ouverture.
const ETOILES = (() => {
  const r = aleatoire(53);
  return Array.from({ length: 26 }, () => ({ x: r() * 100, y: r() * 100, t: 1 + r() * 1.6, d: r() * 4 }));
})();

const REPONSES = [
  ['mythe', 'Mythe'],
  ['realite', 'Réalité'],
];

/*
 * « Mythe ou réalité ? » : une idée reçue à la fois, sous un ciel de nuit. On choisit, la réponse se déplie dessous.
 * Bandeau bas, sur deux colonnes : le titre et le fil d'étoiles (une étoile par idée reçue) à gauche, la phrase à droite.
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
    <section className="relative isolate overflow-hidden py-11 text-white sm:py-14" style={{ background: 'linear-gradient(180deg,#0b0f33 0%,#141a4a 55%,#1c2463 100%)' }} aria-labelledby="mythes-titre">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {ETOILES.map((e, i) => (
          <span key={i} className="absolute animate-scintille rounded-full bg-white motion-reduce:animate-none" style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.t, height: e.t, animationDelay: `${-e.d}s` }} />
        ))}
        {/* Une lueur d'aube au bas du ciel, du côté de la phrase */}
        <span className="absolute inset-x-0 bottom-0 h-full" style={{ background: 'radial-gradient(55% 90% at 72% 115%, rgb(242 179 61 / 0.16), transparent 70%)' }} />
      </div>

      <div className="conteneur grid gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)] lg:items-start">
        <div>
          <h2 id="mythes-titre" className="titre-section" style={{ color: '#fff' }}>
            Mythe ou réalité&nbsp;?
          </h2>
          {/* Le fil d'étoiles : une par idée reçue, celle du moment brille */}
          <div className="relative mt-5 flex w-fit items-center gap-3.5" role="img" aria-label={`Idée reçue ${index + 1} sur ${MYTHES.length}`}>
            <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" aria-hidden="true" />
            {MYTHES.map((_, i) => (
              <span
                key={i}
                className={`relative rounded-full transition-all duration-500 ${
                  i === index ? 'size-3 bg-gold shadow-[0_0_14px_3px_rgb(242_179_61/0.5)]' : i < index ? 'size-[7px] bg-gold/75' : 'size-[7px] bg-[#8088c4]'
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <p key={index} className="max-w-[26ch] animate-fondu font-display text-[clamp(1.5rem,2.5vw,2.05rem)] leading-[1.2] font-normal tracking-[-0.012em] text-balance text-white sm:max-w-[32ch]">
            «&nbsp;{typo(carte.affirmation)}&nbsp;»
          </p>

          <div className="mt-6 flex gap-3" role="group" aria-label="Ta réponse">
            {REPONSES.map(([valeur, libelle]) => (
              <button
                key={valeur}
                type="button"
                aria-pressed={choix === valeur}
                aria-disabled={revele}
                onClick={() => !revele && setChoix(valeur)}
                className={`btn min-w-[8rem] ${choix === valeur ? 'bg-gold text-[#161a2e]' : 'btn-sombre'} ${revele ? 'pointer-events-none' : ''} ${revele && choix !== valeur ? 'opacity-35' : ''}`}
              >
                {libelle}
              </button>
            ))}
          </div>

          {/* La réponse se déplie sous la phrase, sans rien remplacer */}
          <div className={`grid transition-[grid-template-rows] duration-700 ease-(--ease-out) motion-reduce:transition-none ${revele ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} aria-live="polite">
            <div className="overflow-hidden">
              {revele && (
                <div className="mt-7 animate-fondu border-l-2 border-gold pl-5">
                  <p className="text-[1.0625rem] leading-snug font-semibold">
                    <span className="text-gold">{carte.reponse === 'realite' ? 'C’est une réalité.' : 'C’est un mythe.'}</span> <span className="font-normal text-white/65">{juste ? 'Tu avais vu juste.' : 'Beaucoup de gens le pensent aussi.'}</span>
                  </p>
                  <p className="mt-2 max-w-[56ch] leading-relaxed text-white/85">{carte.explication}</p>
                  <button type="button" className="group mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-white underline decoration-white/30 decoration-2 underline-offset-[6px] transition-colors hover:decoration-white" onClick={suivante}>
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
