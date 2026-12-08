import { ArrowLeft, Check, Copy, RefreshCw, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Modale } from '../components/ui.jsx';
import { messageErreur } from './api.js';
import { initiales, pluriel, statutDe } from './outils.js';

/* ───────────── Fenêtre ───────────── */

/*
 * Modale partagée, avec une fonction de fermeture stable : la Modale replace le focus
 * à chaque changement de onFermer, ce qui gênerait la saisie quand la page se met à jour.
 */
export function Fenetre({ onFermer, ...props }) {
  const ref = useRef(onFermer);
  useEffect(() => {
    ref.current = onFermer;
  });
  // Appelle la dernière version de onFermer.
  const fermer = useCallback(() => ref.current?.(), []);
  return <Modale {...props} onFermer={fermer} />;
}

/* ───────────── Pastilles de statut ───────────── */

const TONS = {
  clay: 'bg-clay-tint text-clay',
  gold: 'bg-gold-tint text-ink',
  palm: 'bg-palm-tint text-palm',
  indigo: 'bg-indigo-tint text-indigo',
  gris: 'bg-surface-2 text-ink-soft',
};
const POINTS = { clay: 'bg-clay', gold: 'bg-gold', palm: 'bg-palm', indigo: 'bg-indigo', gris: 'bg-ink-faint' };

// Pastille colorée avec un point et un libellé (la couleur n'est jamais seule).
export function Pastille({ ton = 'gris', children, className = '' }) {
  return (
    <span className={`etiquette shrink-0 whitespace-nowrap ${TONS[ton]} ${className}`}>
      <span className={`size-1.5 rounded-full ${POINTS[ton]}`} aria-hidden="true" />
      {children}
    </span>
  );
}

// Pastille du statut d'un élément (urgence, question, témoignage, article).
export function PastilleStatut({ type, statut }) {
  const { libelle, ton } = statutDe(type, statut);
  return <Pastille ton={ton}>{libelle}</Pastille>;
}

/* ───────────── Filtres ───────────── */

// Rangée de puces pour choisir un filtre (un seul choix à la fois).
export function Filtres({ options, valeur, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="masquer-defilement -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {options.map((o) => (
        <button
          key={o.valeur}
          type="button"
          role="radio"
          aria-checked={valeur === o.valeur}
          className="puce min-h-10 shrink-0 px-3.5 text-[0.92rem]"
          onClick={() => onChange(o.valeur)}
        >
          {o.libelle}
          {o.nombre ? <span className="rounded-full bg-gold px-1.5 text-[0.75rem] font-bold text-[#161a2e]">{o.nombre}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ───────────── États ───────────── */

// Squelette d'une liste de cartes.
export function SqueletteListe({ lignes = 4, hauteur = 'h-24' }) {
  return (
    <div className="grid gap-3" role="status" aria-label="Chargement">
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className={`squelette ${hauteur}`} style={{ opacity: 1 - i * 0.15 }} />
      ))}
    </div>
  );
}

// État vide chaleureux : une icône, une phrase, éventuellement une action.
export function Vide({ icone: Icone, titre, texte, children, ton = 'palm' }) {
  const fonds = { palm: 'bg-palm-tint text-palm', indigo: 'bg-indigo-tint text-indigo', gold: 'bg-gold-tint text-ink' };
  return (
    <div className="flex flex-col items-center gap-3 rounded-(--radius-card) border border-dashed border-line px-6 py-14 text-center">
      {Icone && (
        <span className={`flex size-14 items-center justify-center rounded-full ${fonds[ton]}`}>
          <Icone size={26} aria-hidden="true" />
        </span>
      )}
      <p className="font-display text-[1.25rem] font-bold">{titre}</p>
      {texte && <p className="max-w-[44ch] text-[0.98rem] text-ink-soft">{texte}</p>}
      {children && <div className="mt-1 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

// Encadré d'erreur avec « Réessayer ».
export function Erreur({ erreur, onReessayer }) {
  const reseau = erreur?.code === 'NETWORK_ERROR';
  return (
    <div role="alert" className="carte flex flex-col items-start gap-3 p-6">
      {reseau ? <WifiOff className="text-ink-soft" size={24} aria-hidden="true" /> : null}
      <p className="font-semibold">{reseau ? 'La connexion semble coupée.' : 'Impossible de charger cette page.'}</p>
      <p className="text-ink-soft">{messageErreur(erreur)}</p>
      {onReessayer && (
        <button type="button" className="btn btn-contour btn-sm" onClick={onReessayer}>
          <RefreshCw size={16} aria-hidden="true" />
          Réessayer
        </button>
      )}
    </div>
  );
}

// Bouton « Voir plus » sous une liste paginée.
export function VoirPlus({ liste, mot = 'élément' }) {
  if (!liste.reste) return null;
  return (
    <div className="flex justify-center pt-2">
      <button type="button" className="btn btn-contour btn-sm" onClick={liste.plus} disabled={liste.suite}>
        {liste.suite ? 'Chargement…' : `Voir plus (${pluriel(liste.reste, mot)} de plus)`}
      </button>
    </div>
  );
}

/* ───────────── Petits éléments ───────────── */

// Avatar rond avec les initiales.
export function Avatar({ nom, taille = 'size-9', className = '' }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gold-tint font-display text-[0.85rem] font-bold text-ink ${taille} ${className}`} aria-hidden="true">
      {initiales(nom)}
    </span>
  );
}

// Bouton qui copie un texte dans le presse-papiers et le confirme.
export function BoutonCopier({ texte, libelle = 'Copier', className = 'btn btn-contour btn-sm' }) {
  const [copie, setCopie] = useState(false);
  // Copie le texte et affiche « Copié » deux secondes.
  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
    } catch {
      const zone = document.createElement('textarea');
      zone.value = texte;
      document.body.appendChild(zone);
      zone.select();
      document.execCommand('copy');
      zone.remove();
    }
    setCopie(true);
    setTimeout(() => setCopie(false), 2000);
  }
  return (
    <button type="button" className={className} onClick={copier} aria-live="polite">
      {copie ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      {copie ? 'Copié' : libelle}
    </button>
  );
}

// Interrupteur oui/non avec un libellé et une explication.
export function Interrupteur({ coche, onChange, libelle, description, disabled = false }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-0.5">
        <label htmlFor={id} className="cursor-pointer font-semibold">
          {libelle}
        </label>
        {description && <p className="text-[0.88rem] text-ink-soft">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={coche}
        disabled={disabled}
        onClick={() => onChange(!coche)}
        className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${coche ? 'bg-palm' : 'bg-line'}`}
      >
        <span className={`inline-block size-5 rounded-full bg-white shadow-soft transition-transform duration-200 ease-(--ease-out) ${coche ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

// Champ de formulaire : libellé, saisie, aide et message d'erreur.
export function Champ({ libelle, aide, erreur, children, facultatif = false }) {
  return (
    <label className="champ">
      <span>
        {libelle}
        {facultatif && <span className="font-normal text-ink-faint"> (facultatif)</span>}
      </span>
      {children}
      {erreur ? (
        <p className="text-[0.88rem] font-medium text-clay" role="alert">
          {erreur}
        </p>
      ) : (
        aide && <p className="text-[0.86rem] text-ink-soft">{aide}</p>
      )}
    </label>
  );
}

/* ───────────── Mise en page ───────────── */

// Barre d'outils d'une page : texte d'introduction à gauche, actions à droite.
export function BarrePage({ intro, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {intro ? <p className="max-w-[60ch] text-ink-soft">{intro}</p> : <span />}
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/*
 * Vue liste + détail : côte à côte sur grand écran, l'une après l'autre sur téléphone.
 * `detail` est null quand rien n'est sélectionné.
 */
export function VueDivisee({ liste, detail, onFermer, libelleRetour = 'Retour à la liste', vide }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(320px,420px)_1fr] lg:items-start xl:grid-cols-[minmax(360px,460px)_1fr]">
      <div className={detail ? 'hidden lg:block' : ''}>{liste}</div>
      <div className={detail ? '' : 'hidden lg:block'}>
        {detail ? (
          <div className="lg:sticky lg:top-24">
            <button type="button" onClick={onFermer} className="btn btn-discret btn-sm mb-3 -ml-2 lg:hidden">
              <ArrowLeft size={18} aria-hidden="true" />
              {libelleRetour}
            </button>
            {detail}
          </div>
        ) : (
          vide ?? null
        )}
      </div>
    </div>
  );
}

// Fenêtre de confirmation, réservée aux actions définitives.
export function Confirmation({ ouvert, titre, texte, libelle = 'Confirmer', ton = 'clay', enCours = false, onConfirmer, onFermer }) {
  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titre={titre} largeur="max-w-[480px]">
      <p className="text-ink-soft">{texte}</p>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-contour" onClick={onFermer} autoFocus>
          Annuler
        </button>
        <button type="button" className={`btn ${ton === 'clay' ? 'btn-clay' : 'btn-indigo'}`} onClick={onConfirmer} disabled={enCours}>
          {enCours ? 'Un instant…' : libelle}
        </button>
      </div>
    </Fenetre>
  );
}

// Ligne « clé : valeur » dans un panneau de détail.
export function Info({ libelle, children }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-[0.85rem] font-medium text-ink-soft">{libelle}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

// Touche de clavier affichée (aide aux raccourcis).
export function Touche({ children }) {
  return <kbd className="inline-flex min-w-6 items-center justify-center rounded-md border border-line bg-surface-2 px-1.5 font-sans text-[0.8rem] font-semibold text-ink-soft">{children}</kbd>;
}
