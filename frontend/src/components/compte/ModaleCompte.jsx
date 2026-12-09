import { useEffect, useRef, useState } from 'react';
import { changerMode, connecter, connecterGoogle, demanderLien, fermerCompte, inscrire, useCompte } from '../../lib/compte.js';
import { Modale } from '../ui.jsx';

const TITRES = { inscription: 'Crée ton compte', connexion: 'Connexion', oubli: 'Mot de passe oublié' };
const BOUTONS = { inscription: 'Créer mon compte', connexion: 'Me connecter', oubli: 'Envoyer le lien' };

// Message d'erreur lisible pour une erreur d'API.
export function messageCompte(erreur) {
  if (erreur.code === 'NETWORK_ERROR') return 'La connexion semble coupée. Réessaie.';
  if (erreur.status === 400 && erreur.details?.length) return erreur.details.map((d) => d.message).join(' ');
  if (erreur.status === 400 && erreur.code === 'VALIDATION_ERROR') return 'Vérifie les champs, puis réessaie.';
  return erreur.message || 'Quelque chose n’a pas marché. Réessaie.';
}

let chargementGoogle = null;

// Charge une seule fois le script du bouton Google.
function chargerGoogle() {
  chargementGoogle ??= new Promise((ok, ko) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = ok;
    script.onerror = () => {
      chargementGoogle = null;
      ko();
    };
    document.head.appendChild(script);
  });
  return chargementGoogle;
}

// Bouton officiel « Continuer avec Google » : renvoie le jeton d'identité à onJeton.
function BoutonGoogle({ clientId, texte, onJeton }) {
  const zone = useRef(null);
  const rappel = useRef(onJeton);

  useEffect(() => {
    rappel.current = onJeton;
  });

  useEffect(() => {
    let actif = true;
    chargerGoogle()
      .then(() => {
        if (!actif || !zone.current) return;
        window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => rappel.current(r.credential) });
        window.google.accounts.id.renderButton(zone.current, { theme: 'outline', size: 'large', shape: 'pill', text: texte, locale: 'fr', width: Math.min(400, zone.current.offsetWidth) });
      })
      .catch(() => {});
    return () => {
      actif = false;
    };
  }, [clientId, texte]);

  return <div ref={zone} className="flex min-h-11 justify-center" />;
}

// Formulaire d'un mode : inscription, connexion ou mot de passe oublié.
function Formulaire({ mode, raison, google }) {
  const [v, setV] = useState({ pseudo: '', email: '', motDePasse: '' });
  const [etat, setEtat] = useState({ envoi: false, erreur: null, envoye: false });
  const maj = (champ) => (e) => setV((x) => ({ ...x, [champ]: e.target.value }));

  // Lance une action et affiche son erreur éventuelle.
  async function lancer(action) {
    setEtat({ envoi: true, erreur: null, envoye: false });
    try {
      await action();
      setEtat({ envoi: false, erreur: null, envoye: mode === 'oubli' });
    } catch (erreur) {
      setEtat({ envoi: false, erreur, envoye: false });
    }
  }

  // Envoie le formulaire selon le mode.
  function envoyer(event) {
    event.preventDefault();
    if (etat.envoi) return;
    const email = v.email.trim();
    if (mode === 'inscription') lancer(() => inscrire({ pseudo: v.pseudo.trim(), email, motDePasse: v.motDePasse }));
    else if (mode === 'connexion') lancer(() => connecter({ email, motDePasse: v.motDePasse }));
    else lancer(() => demanderLien(email));
  }

  const phrase = mode === 'oubli' ? 'On t’envoie un lien pour en choisir un nouveau.' : (raison ?? (mode === 'inscription' ? 'Pour garder ta météo, tes écrits, tes favoris et tes questions privées.' : null));

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-5">
      {phrase && <p className="-mt-2 text-[0.98rem] text-ink-soft">{phrase}</p>}

      {google && mode !== 'oubli' && (
        <>
          <BoutonGoogle clientId={google} texte={mode === 'connexion' ? 'signin_with' : 'continue_with'} onJeton={(c) => lancer(() => connecterGoogle(c))} />
          <p className="-my-1 text-center text-[0.9rem] text-ink-soft">ou avec ton e-mail</p>
        </>
      )}

      {mode === 'inscription' && (
        <label className="champ">
          <span>Pseudo</span>
          <input className="saisie" value={v.pseudo} onChange={maj('pseudo')} maxLength={40} autoComplete="nickname" autoFocus />
        </label>
      )}
      <label className="champ">
        <span>E-mail</span>
        <input type="email" className="saisie" value={v.email} onChange={maj('email')} maxLength={254} autoComplete="email" autoFocus={mode !== 'inscription'} />
      </label>
      {mode !== 'oubli' && (
        <div className="grid gap-2">
          <label className="champ">
            <span>Mot de passe</span>
            <input type="password" className="saisie" value={v.motDePasse} onChange={maj('motDePasse')} maxLength={200} autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'} placeholder={mode === 'inscription' ? '8 caractères minimum' : undefined} />
          </label>
          {mode === 'connexion' && (
            <button type="button" className="lien w-fit text-[0.9rem]" onClick={() => changerMode('oubli')}>
              Mot de passe oublié ?
            </button>
          )}
        </div>
      )}

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-surface-2 p-4 font-medium">
          {messageCompte(etat.erreur)}
        </p>
      )}
      {etat.envoye && (
        <p role="status" className="rounded-2xl bg-palm-tint p-4">
          Si un compte existe avec cet e-mail, le lien vient d’y être envoyé. Pense à regarder dans les spams.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button type="button" className="lien text-[0.95rem]" onClick={() => changerMode(mode === 'inscription' ? 'connexion' : 'inscription')}>
          {mode === 'inscription' ? 'J’ai déjà un compte' : 'Créer un compte'}
        </button>
        <div className="ml-auto flex gap-3">
          <button type="button" className="btn btn-discret" onClick={fermerCompte}>
            Annuler
          </button>
          <button type="submit" className="btn btn-indigo" disabled={etat.envoi}>
            {etat.envoi ? 'Un instant…' : BOUTONS[mode]}
          </button>
        </div>
      </div>
    </form>
  );
}

// Fenêtre de compte, ouverte depuis n'importe où (ouvrirCompte, exigerCompte).
export default function ModaleCompte() {
  const { fenetre, google } = useCompte();
  return (
    <Modale ouvert={Boolean(fenetre)} onFermer={fermerCompte} titre={fenetre ? TITRES[fenetre.mode] : ''} largeur="max-w-[480px]">
      {fenetre && <Formulaire key={fenetre.mode} mode={fenetre.mode} raison={fenetre.raison} google={google} />}
    </Modale>
  );
}
