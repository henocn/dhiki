import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { MYTHES } from '../../content/mythes.js';
import { aleatoire } from '../../components/illustrations/Tissage.jsx';
import { typo } from '../../lib/utils.js';

// Quelques étoiles, placées une fois pour toutes : la section reprend le ciel de nuit de l'ouverture.
const ETOILES = (() => {
  const r = aleatoire(53);
  return Array.from({ length: 22 }, () => ({ x: r() * 100, y: r() * 100, t: 1 + r() * 1.4, d: r() * 4 }));
})();

// Trait de stylo sous un mot : dit « tu peux toucher ».
function Souligne() {
  return (
    <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 -bottom-1 h-[7px] w-full" fill="none" aria-hidden="true">
      <path d="M2 5 C 22 1.5, 48 7, 70 3.5 S 92 3, 98 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Tour de stylo autour de la bonne réponse, comme on entoure un mot sur une feuille.
function Entoure() {
  return (
    <svg viewBox="0 0 200 80" preserveAspectRatio="none" className="pointer-events-none absolute top-[-20%] left-[-15%] h-[140%] w-[130%] overflow-visible text-gold" fill="none" aria-hidden="true">
      <path className="trace" pathLength="1" d="M 30 16 C 70 2, 150 4, 182 24 C 204 40, 186 66, 128 73 C 78 79, 18 72, 9 46 C 3 24, 34 9, 78 7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

// Trait de stylo qui barre l'autre mot.
function Barre() {
  return (
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="pointer-events-none absolute top-[38%] left-[-5%] h-[30%] w-[110%] overflow-visible" fill="none" aria-hidden="true">
      <path className="trace" pathLength="1" d="M2 13 C 26 6, 62 15, 98 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/*
 * « Mythe ou réalité ? » : une idée reçue à la fois, sous le ciel de nuit du site.
 * Le titre est la réponse : on touche « Mythe » ou « réalité », la bonne réponse est entourée au stylo, l'autre barrée,
 * et l'explication se déplie dessous. Pas de score, pas de mauvaise réponse humiliante.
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

  // Un des deux mots du titre : bouton tant qu'on n'a pas répondu, puis entouré ou barré.
  const mot = (valeur, libelle) => {
    const vrai = revele && carte.reponse === valeur;
    const faux = revele && !vrai;
    return (
      <button
        type="button"
        aria-pressed={choix === valeur}
        aria-disabled={revele}
        onClick={() => !revele && setChoix(valeur)}
        className={`relative transition-[color,opacity] duration-500 ${revele ? 'cursor-default' : 'cursor-pointer text-white hover:text-gold'} ${faux ? 'text-white/40' : ''}`}
      >
        {libelle}
        {!revele && <Souligne />}
        {vrai && <Entoure />}
        {faux && <Barre />}
      </button>
    );
  };

  return (
    <section className="relative isolate overflow-hidden py-11 text-white sm:py-14" style={{ background: 'linear-gradient(180deg,#0b0f33 0%,#141a4a 60%,#1a2158 100%)' }} aria-labelledby="mythes-titre">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {ETOILES.map((e, i) => (
          <span key={i} className="absolute animate-scintille rounded-full bg-white motion-reduce:animate-none" style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.t, height: e.t, animationDelay: `${-e.d}s` }} />
        ))}
      </div>

      <div className="conteneur grid gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div>
          <p className="text-[0.92rem] text-white/55">
            On entend souvent, {index + 1} sur {MYTHES.length}
          </p>
          <p key={index} className="mt-3 max-w-[24ch] animate-fondu font-display text-[clamp(1.55rem,2.6vw,2.15rem)] leading-[1.2] font-normal tracking-[-0.012em] text-balance">
            «&nbsp;{typo(carte.affirmation)}&nbsp;»
          </p>
        </div>

        <div>
          <h2 id="mythes-titre" className="sr-only">
            Mythe ou réalité&nbsp;?
          </h2>
          <div key={index} className="flex flex-wrap items-baseline gap-x-[0.38em] font-display text-[clamp(2rem,3.5vw,2.9rem)] leading-[1.15] tracking-[-0.018em]" role="group" aria-label="Ta réponse">
            {mot('mythe', 'Mythe')}
            <span className="text-[0.62em] text-white/55 italic">ou</span>
            {mot('realite', 'réalité')}
            <span aria-hidden="true">?</span>
          </div>

          {/* Annotation à la main, comme sur le ciel de l'ouverture : seulement à la première idée reçue */}
          {!revele && index === 0 && (
            <p className="mt-3 flex items-end gap-2 font-quote text-[1.15rem] leading-none text-white/75 italic" aria-hidden="true">
              <svg viewBox="0 0 30 34" className="h-7 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M24 31 C 15 28, 8 19, 9 5" />
                <path d="M3 11 L 9 4 L 15 10" />
              </svg>
              touche ta réponse
            </p>
          )}

          {/* L'explication se déplie sous le titre, sans rien remplacer */}
          <div className={`grid transition-[grid-template-rows] duration-700 ease-(--ease-out) motion-reduce:transition-none ${revele ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} aria-live="polite">
            <div className="overflow-hidden">
              {revele && (
                <div className="animate-fondu pt-6">
                  <p className="sr-only">{carte.reponse === 'realite' ? 'C’est une réalité.' : 'C’est un mythe.'}</p>
                  <p className="font-quote text-[1.2rem] leading-snug text-gold italic">{juste ? 'Tu avais vu juste.' : 'Beaucoup de gens le pensent aussi.'}</p>
                  <p className="mt-2 max-w-[52ch] leading-relaxed text-white/85">{carte.explication}</p>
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
