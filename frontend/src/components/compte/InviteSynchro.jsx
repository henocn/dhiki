import { ouvrirCompte, useCompte } from '../../lib/compte.js';

/*
 * Petite phrase sous une action déjà faite : ce qui vient d'être gardé l'est sur ce téléphone.
 * Le compte n'est qu'une option pour le retrouver ailleurs ; il ne bloque jamais l'action.
 * Rien ne s'affiche quand la personne est déjà connectée.
 */
export default function InviteSynchro({ quoi = 'Gardé sur ce téléphone.', className = '' }) {
  const { compte } = useCompte();
  if (compte) return null;
  return (
    <p className={`text-[0.95rem] text-ink-soft ${className}`}>
      {quoi}{' '}
      <button type="button" className="lien" onClick={() => ouvrirCompte('inscription', 'Pour retrouver ton espace sur un autre téléphone.')}>
        Crée un compte
      </button>{' '}
      pour le retrouver sur un autre appareil.
    </p>
  );
}
