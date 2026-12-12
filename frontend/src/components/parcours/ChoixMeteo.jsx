import { HUMEURS } from '../../lib/meteo.js';
import MeteoIcone from '../illustrations/Meteo.jsx';

/*
 * Les neuf météos intérieures, comme des perles sur un fil (vocabulaire partagé de lib/meteo.js).
 * taille « grande » : parcours Faire le point (trois rangs) ; « normale » : accueil ; « compacte » : fin d'exercice, Mon espace.
 * Sur grand écran, « normale » et « compacte » tiennent sur un seul fil ; sur mobile, trois rangs de trois.
 */
const TAILLES = {
  grande: { grille: 'grid-cols-3 gap-y-8 [--perle:72px] sm:gap-y-10 sm:[--perle:88px]', icone: 44, texte: 'text-[1rem] sm:text-[1.05rem]' },
  normale: { grille: 'grid-cols-3 gap-y-6 [--perle:62px] lg:grid-cols-9 lg:[--perle:80px]', icone: 34, echelle: 'lg:scale-[1.3]', texte: 'text-[0.92rem] lg:text-[0.98rem]' },
  compacte: { grille: 'grid-cols-3 gap-y-5 [--perle:54px] lg:grid-cols-9', icone: 30, texte: 'text-[0.86rem]' },
};

export default function ChoixMeteo({ valeur, onChoisir, taille = 'compacte', libelle = 'Ta météo intérieure', className = '', desactive = false }) {
  const t = TAILLES[taille] ?? TAILLES.compacte;
  return (
    <div role="radiogroup" aria-label={libelle} className={`grid ${t.grille} ${className}`}>
      {HUMEURS.map((h) => {
        const choisi = valeur === h.id;
        return (
          <button
            key={h.id}
            type="button"
            role="radio"
            aria-checked={choisi}
            disabled={desactive}
            onClick={() => onChoisir(h.id)}
            className={`group relative flex cursor-pointer flex-col items-center gap-2.5 px-1 text-center transition-opacity duration-300 before:absolute before:inset-x-0 before:top-[calc(var(--perle)/2)] before:h-px before:bg-ink/15 disabled:cursor-default ${
              valeur && !choisi ? 'opacity-50 hover:opacity-100' : ''
            }`}
          >
            {/* La perle reste claire la nuit : les icônes sombres (« Sans espoir ») y restent lisibles. */}
            <span
              className={`relative flex size-(--perle) items-center justify-center rounded-full bg-surface transition-[box-shadow,transform] duration-300 ease-(--ease-out) group-active:scale-[0.94] nuit:bg-[#e9e5d8] ${
                choisi ? 'shadow-[inset_0_0_0_1.5px_var(--ink),0_0_0_4px_var(--paper)] nuit:shadow-[0_0_0_2px_var(--gold)]' : 'group-hover:-translate-y-0.5 group-hover:shadow-[inset_0_0_0_1px_var(--line)]'
              }`}
            >
              <span className={t.echelle ?? ''}>
                <MeteoIcone icone={h.icone} couleur={h.couleur} taille={t.icone} />
              </span>
            </span>
            <span className={`leading-tight whitespace-nowrap transition-colors ${t.texte} ${choisi ? 'font-semibold text-ink' : 'font-medium text-ink-soft group-hover:text-ink'}`}>{h.libelle}</span>
          </button>
        );
      })}
    </div>
  );
}
