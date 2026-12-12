import { useEffect, useRef, useState } from 'react';
import { changerMode, connecter, connecterGoogle, demanderLien, fermerCompte, inscrire, useCompte } from '../../lib/compte.js';
import { aleatoire } from '../illustrations/Tissage.jsx';
import Logo from '../layout/Logo.jsx';
import { FilKente, Modale } from '../ui.jsx';

const TITRES = { inscription: 'Crée ton compte', connexion: 'Connexion', oubli: 'Mot de passe oublié' };
const BOUTONS = { inscription: 'Créer mon compte', connexion: 'Me connecter', oubli: 'Envoyer le lien' };

// Message d'erreur lisible pour une erreur d'API.
export function messageCompte(erreur) {
  if (erreur.code === 'NETWORK_ERROR') return 'La connexion semble coupée. Réessaie.';
  if (erreur.status === 400 && erreur.details?.length) return erreur.details.map((d) => d.message).join(' ');
  if (erreur.status === 400 && erreur.code === 'VALIDATION_ERROR') return 'Vérifie les champs, puis réessaie.';
  return erreur.message || 'Quelque chose n’a pas marché. Réessaie.';
}

// Étoiles du volet, placées une fois pour toutes.
const ETOILES = (() => {
  const r = aleatoire(19);
  return Array.from({ length: 22 }, () => ({ x: r() * 100, y: r() * 100, t: 1 + r() * 1.5, d: r() * 4 }));
})();

const RAISON = 'Pour garder ta météo, tes écrits, tes favoris et tes questions privées.';

// Volet de gauche (ordinateur) : le ciel de nuit du site, le logo, et la raison d'avoir un compte.
function Volet({ raison }) {
  return (
    <div className="relative isolate flex h-full flex-col justify-between overflow-hidden p-8 text-white" style={{ background: 'linear-gradient(180deg,#0b0f33 0%,#141a4a 55%,#1c2463 100%)' }}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {ETOILES.map((e, i) => (
          <span key={i} className="absolute animate-scintille rounded-full bg-white motion-reduce:animate-none" style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.t, height: e.t, animationDelay: `${-e.d}s` }} />
        ))}
        <span className="absolute inset-0" style={{ background: 'radial-gradient(80% 60% at 30% 112%, rgb(242 179 61 / 0.2), transparent 70%)' }} />
      </div>
      <Logo clair taille={30} />
      <div>
        <FilKente className="w-12" />
        <p className="mt-4 font-display text-[1.85rem] leading-[1.12] tracking-[-0.015em]">Ton espace, rien qu’à toi.</p>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-white/70">{raison ?? RAISON}</p>
      </div>
    </div>
  );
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

  // La raison d'avoir un compte est dans le volet sur ordinateur ; sur mobile (pas de volet) elle reste au-dessus du formulaire.
  const phrase = mode === 'oubli' ? 'On t’envoie un lien pour en choisir un nouveau.' : (raison ?? (mode === 'inscription' ? RAISON : null));

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-3 sm:gap-4">
      {phrase && <p className={`-mt-2 text-[0.98rem] text-ink-soft ${mode === 'oubli' ? '' : 'md:hidden'}`}>{phrase}</p>}

      {google && mode !== 'oubli' && (
        <>
          <BoutonGoogle clientId={google} texte={mode === 'connexion' ? 'signin_with' : 'continue_with'} onJeton={(c) => lancer(() => connecterGoogle(c))} />
          <p className="-my-1 flex items-center gap-3 text-[0.9rem] text-ink-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">ou avec ton e-mail</p>
        </>
      )}

      <div className={`grid gap-4 ${mode === 'inscription' ? 'sm:grid-cols-2' : ''}`}>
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
      </div>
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

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
        <button type="button" className="lien text-[0.95rem]" onClick={() => changerMode(mode === 'inscription' ? 'connexion' : 'inscription')}>
          {mode === 'inscription' ? 'J’ai déjà un compte' : 'Créer un compte'}
        </button>
        <button type="submit" className="btn btn-indigo ml-auto" disabled={etat.envoi}>
          {etat.envoi ? 'Un instant…' : BOUTONS[mode]}
        </button>
      </div>
    </form>
  );
}

// Fenêtre de compte, ouverte depuis n'importe où (ouvrirCompte, exigerCompte).
export default function ModaleCompte() {
  const { fenetre, google } = useCompte();
  return (
    <Modale ouvert={Boolean(fenetre)} onFermer={fermerCompte} titre={fenetre ? TITRES[fenetre.mode] : ''} largeur="max-w-[480px] md:max-w-[840px]" volet={fenetre ? <Volet raison={fenetre.raison} /> : null}>
      {fenetre && <Formulaire key={fenetre.mode} mode={fenetre.mode} raison={fenetre.raison} google={google} />}
    </Modale>
  );
}
