import { HUMEURS } from '../../lib/meteo.js';
import MeteoIcone from '../illustrations/Meteo.jsx';

/*
 * Les neuf météos intérieures sous forme de tuiles à choisir (vocabulaire partagé de lib/meteo.js).
 * taille « grande » : parcours Faire le point ; « compacte » : fin d'exercice, Mon espace (etroit = 3 colonnes partout).
 */
export default function ChoixMeteo({ valeur, onChoisir, taille = 'compacte', etroit = false, libelle = 'Ta météo intérieure', className = '', desactive = false }) {
  const grande = taille === 'grande';
  return (
    <div
      role="radiogroup"
      aria-label={libelle}
      className={`grid grid-cols-3 ${grande ? 'gap-3 sm:gap-4' : etroit ? 'gap-2' : 'gap-2 sm:grid-cols-9'} ${className}`}
    >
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
            className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border text-center transition-[transform,border-color,background-color,box-shadow] duration-200 ease-(--ease-out) active:scale-[0.96] disabled:cursor-default ${
              grande ? 'min-h-[118px] gap-2.5 p-3 sm:min-h-[148px]' : 'min-h-[92px] gap-1.5 p-2'
            } ${choisi ? 'border-ink bg-surface shadow-lift' : 'border-line bg-surface hover:border-ink-soft'}`}
          >
            {choisi && <span className="absolute inset-x-5 bottom-0 h-1 rounded-t-full" style={{ background: h.couleur }} aria-hidden="true" />}
            {/* Pastille claire derrière l'icône : les couleurs sombres (« Sans espoir ») restent lisibles la nuit. */}
            <span
              className={`flex items-center justify-center rounded-full bg-surface-2 transition-transform duration-300 ease-(--ease-out) nuit:bg-ink/90 ${grande ? 'size-16' : 'size-11'} ${choisi ? 'scale-110' : 'group-hover:scale-105'}`}
            >
              <MeteoIcone icone={h.icone} couleur={h.couleur} taille={grande ? 44 : 30} />
            </span>
            <span className={`leading-tight font-semibold ${grande ? 'text-[1rem] sm:text-[1.05rem]' : 'text-[0.82rem]'}`}>{h.libelle}</span>
          </button>
        );
      })}
    </div>
  );
}
