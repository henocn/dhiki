import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { messageCompte } from '../components/compte/ModaleCompte.jsx';
import { nouveauMotDePasse, ouvrirCompte } from '../lib/compte.js';

// Page ouverte depuis le lien « mot de passe oublié » reçu par e-mail.
export default function MotDePasse() {
  const [params] = useSearchParams();
  const jeton = params.get('jeton') ?? '';
  const [motDePasse, setMotDePasse] = useState('');
  const [etat, setEtat] = useState({ envoi: false, erreur: null });
  const navigate = useNavigate();

  // Enregistre le nouveau mot de passe puis ouvre Mon espace.
  async function envoyer(event) {
    event.preventDefault();
    if (etat.envoi) return;
    setEtat({ envoi: true, erreur: null });
    try {
      await nouveauMotDePasse(jeton, motDePasse);
      navigate('/mon-espace', { replace: true });
    } catch (erreur) {
      setEtat({ envoi: false, erreur });
    }
  }

  return (
    <section className="conteneur grid max-w-[520px] gap-6 py-16 sm:py-24">
      <h1 className="text-[clamp(2rem,5vw,2.8rem)] leading-tight font-bold">Nouveau mot de passe</h1>
      {!jeton ? (
        <p className="text-ink-soft">
          Ce lien est incomplet.{' '}
          <button type="button" className="lien" onClick={() => ouvrirCompte('oubli')}>
            Redemander un lien
          </button>
        </p>
      ) : (
        <form onSubmit={envoyer} noValidate className="grid gap-5">
          <label className="champ">
            <span>Mot de passe</span>
            <input type="password" className="saisie" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} maxLength={200} autoComplete="new-password" placeholder="8 caractères minimum" autoFocus />
          </label>
          {etat.erreur && (
            <p role="alert" className="rounded-2xl bg-surface-2 p-4 font-medium">
              {messageCompte(etat.erreur)}
            </p>
          )}
          <button type="submit" className="btn btn-indigo w-fit" disabled={etat.envoi}>
            {etat.envoi ? 'Un instant…' : 'Enregistrer'}
          </button>
        </form>
      )}
    </section>
  );
}
