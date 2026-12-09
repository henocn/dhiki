import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';

/*
 * Pièces communes aux outils (exercices).
 * Contrat d'un outil : <Outil exercice={…} sombre={bool} onTerminer={(resume) => …} />
 * resume = { titre, texte, details?: ReactNode, ecrit?: { label, contenu } }.
 */

// Choix d'un outil regroupé (rythme de respiration, thème du journal) : une rangée de puces.
export function ChoixOutil({ options, valeur, onChoisir, libelle, sombre = false }) {
  return (
    <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={libelle}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={valeur === o.id}
          onClick={() => onChoisir(o.id)}
          className={
            sombre
              ? `min-h-11 rounded-full px-4 text-[0.95rem] font-semibold transition-colors ${valeur === o.id ? "bg-white text-indigo-deep" : "bg-white/10 text-white/80 hover:bg-white/18"}`
              : "puce"
          }
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}

// Titre d'une étape : reçoit le focus à chaque changement pour les lecteurs d'écran.
export function TitreEtape({ children, sousTitre, sombre = false, cle, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (cle !== undefined) ref.current?.focus({ preventScroll: true });
  }, [cle]);
  return (
    <div className={`grid gap-3 ${className}`}>
      <h2 ref={ref} tabIndex={-1} className={`text-[clamp(1.7rem,4.2vw,2.6rem)] leading-[1.1] font-bold outline-none ${sombre ? 'text-white' : ''}`}>
        {children}
      </h2>
      {sousTitre && <p className={`max-w-[56ch] text-[1.08rem] ${sombre ? 'text-white/70' : 'text-ink-soft'}`}>{sousTitre}</p>}
    </div>
  );
}

// Boutons « Précédent » / « Continuer » en bas d'une étape.
export function NavEtapes({ onPrecedent, onSuivant, libelleSuivant = 'Continuer', suivantDesactive = false, sombre = false, children }) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      {onPrecedent && (
        <button type="button" onClick={onPrecedent} className={`btn ${sombre ? 'btn-sombre' : 'btn-discret'}`}>
          <ArrowLeft size={18} aria-hidden="true" />
          Précédent
        </button>
      )}
      {children}
      {onSuivant && (
        <button type="button" onClick={onSuivant} disabled={suivantDesactive} className={`btn ml-auto ${sombre ? 'btn-gold' : 'btn-indigo'}`}>
          {libelleSuivant}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// Liste « question → réponse » pour récapituler ce qui a été écrit.
export function ListeReponses({ elements }) {
  return (
    <dl className="grid gap-3">
      {elements.map((e, i) => (
        <div key={i} className="rounded-2xl bg-surface-2 p-4 sm:p-5">
          <dt className="text-[0.92rem] font-semibold text-ink-soft">{e.question}</dt>
          <dd className="mt-1 whitespace-pre-line">{e.reponse?.trim() ? e.reponse : <span className="text-ink-faint">Pas de réponse, et c’est très bien aussi.</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

// Assemble un texte brut (pour Mes écrits et l'export PDF) à partir de questions / réponses.
export function texteDepuis(elements) {
  return elements.map((e) => `${e.question}\n${e.reponse?.trim() || '(pas de réponse)'}`).join('\n\n');
}
