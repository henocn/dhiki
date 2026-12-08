import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import Logo from '../../components/layout/Logo.jsx';
import Tissage from '../../components/illustrations/Tissage.jsx';
import { BASE } from '../outils.js';
import { useSession } from '../session.jsx';

// Cadre des écrans d'accès : panneau de marque indigo à gauche, formulaire à droite.
export function CadreAcces({ titre, sousTitre, children }) {
  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(380px,5fr)_7fr]">
      <aside className="relative flex flex-col overflow-hidden bg-indigo-deep text-white">
        <div className="flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-9">
          <Logo clair taille={36} />
          <span className="rounded-full border border-white/20 px-3 py-1 text-[0.82rem] font-semibold text-white/80">Espace équipe</span>
        </div>
        <div className="hidden flex-1 flex-col justify-center gap-5 px-10 lg:flex xl:px-14">
          <p className="max-w-[16ch] font-display text-[clamp(2.2rem,3.4vw,3.1rem)] leading-[1.05] font-bold text-white">Chaque message compte.</p>
          <p className="max-w-[38ch] text-[1.08rem] text-white/75">
            Ici, l’équipe DHIKI répond aux jeunes, publie les articles et veille sur les demandes d’aide. Un pas à la fois.
          </p>
        </div>
        <Tissage colonnes={30} rangees={2} taille={22} seed={11} className="mt-6 block h-10 w-full lg:mt-0 lg:h-[50px]" />
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-8 lg:py-16">
        <div className="w-full max-w-[420px]">
          <h1 className="text-[clamp(1.9rem,3vw,2.4rem)] font-bold">{titre}</h1>
          {sousTitre && <p className="mt-2 text-ink-soft">{sousTitre}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

// Champ mot de passe avec un bouton pour l'afficher en clair.
export function ChampMotDePasse({ libelle, valeur, onChange, autoComplete, aide, erreur, autoFocus = false }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="champ">
      <label htmlFor={id} className="text-[0.92rem] font-semibold">
        {libelle}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="saisie pr-14"
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required
          aria-invalid={erreur ? true : undefined}
          aria-describedby={aide || erreur ? `${id}-aide` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="btn-icone absolute top-1/2 right-1 -translate-y-1/2"
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
        </button>
      </div>
      {(erreur || aide) && (
        <p id={`${id}-aide`} className={`text-[0.86rem] ${erreur ? 'font-medium text-clay' : 'text-ink-soft'}`}>
          {erreur || aide}
        </p>
      )}
    </div>
  );
}

// Message d'erreur en tête de formulaire.
export function AlerteFormulaire({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-5 rounded-2xl border border-clay/30 bg-clay-tint px-4 py-3 text-[0.96rem] font-medium text-ink">
      {children}
    </div>
  );
}

// Traduit une erreur de connexion en phrase claire.
function messageConnexion(erreur) {
  switch (erreur?.code) {
    case 'INVALID_CREDENTIALS':
      return 'Email ou mot de passe incorrect. Vérifie les deux, puis réessaie.';
    case 'VALIDATION_ERROR':
      return 'L’adresse email ne semble pas valide.';
    case 'TOO_MANY_REQUESTS':
      return 'Trop de tentatives. Attends quelques minutes avant de réessayer.';
    case 'NETWORK_ERROR':
      return 'Impossible de joindre le serveur. Vérifie ta connexion internet.';
    default:
      return 'La connexion n’a pas marché. Réessaie dans un instant.';
  }
}

// Écran de connexion (email + mot de passe).
export default function Connexion() {
  const { connexion, expiree } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    document.title = 'Connexion · DHIKI Admin';
  }, []);

  // Envoie les identifiants puis revient à la page demandée.
  async function envoyer(event) {
    event.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      await connexion(email.trim(), motDePasse);
      const retour = params.get('retour');
      navigate(retour && retour.startsWith(BASE) ? retour : BASE, { replace: true });
    } catch (e) {
      setErreur(e);
      setEnCours(false);
    }
  }

  return (
    <CadreAcces titre="Bon retour parmi nous" sousTitre="Connecte-toi pour retrouver ce qui t’attend aujourd’hui.">
      {expiree && !erreur && <AlerteFormulaire>Ta session a expiré. Reconnecte-toi pour continuer.</AlerteFormulaire>}
      <AlerteFormulaire>{erreur ? messageConnexion(erreur) : null}</AlerteFormulaire>
      <form onSubmit={envoyer} className="grid gap-5">
        <label className="champ">
          <span>Adresse email</span>
          <input type="email" className="saisie" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus inputMode="email" />
        </label>
        <ChampMotDePasse libelle="Mot de passe" valeur={motDePasse} onChange={setMotDePasse} autoComplete="current-password" />
        <button type="submit" className="btn btn-indigo mt-2 w-full" disabled={enCours}>
          {enCours ? 'Connexion…' : 'Se connecter'}
          {!enCours && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </form>
      <p className="mt-8 flex items-start gap-2.5 text-[0.9rem] text-ink-soft">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-palm" aria-hidden="true" />
        Mot de passe oublié ? Demande à une personne admin de l’équipe de le réinitialiser pour toi.
      </p>
    </CadreAcces>
  );
}

// Écran imposé après une connexion avec un mot de passe temporaire.
export function ChoisirMotDePasse() {
  const { changerMotDePasse, deconnexion, utilisateur } = useSession();
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    document.title = 'Choisis ton mot de passe · DHIKI Admin';
  }, []);

  // Vérifie et enregistre le nouveau mot de passe.
  async function envoyer(event) {
    event.preventDefault();
    setErreur('');
    if (nouveau.length < 10) return setErreur('Le nouveau mot de passe doit contenir au moins 10 caractères.');
    if (nouveau !== confirmation) return setErreur('Les deux mots de passe ne sont pas identiques.');
    if (nouveau === actuel) return setErreur('Choisis un mot de passe différent du mot de passe temporaire.');
    setEnCours(true);
    try {
      await changerMotDePasse(actuel, nouveau);
    } catch (e) {
      setErreur(e.code === 'INVALID_PASSWORD' ? 'Le mot de passe temporaire est incorrect.' : e.details?.[0]?.message || e.message);
      setEnCours(false);
    }
  }

  return (
    <CadreAcces titre="Choisis ton mot de passe" sousTitre={`Bienvenue${utilisateur?.nom ? `, ${utilisateur.nom.split(' ')[0]}` : ''} ! Ton compte utilise un mot de passe temporaire : remplace-le par un mot de passe à toi.`}>
      <AlerteFormulaire>{erreur}</AlerteFormulaire>
      <form onSubmit={envoyer} className="grid gap-5">
        <ChampMotDePasse libelle="Mot de passe temporaire" valeur={actuel} onChange={setActuel} autoComplete="current-password" autoFocus />
        <ChampMotDePasse libelle="Nouveau mot de passe" valeur={nouveau} onChange={setNouveau} autoComplete="new-password" aide="Au moins 10 caractères. Une phrase facile à retenir marche très bien." />
        <ChampMotDePasse libelle="Confirme le nouveau mot de passe" valeur={confirmation} onChange={setConfirmation} autoComplete="new-password" />
        <button type="submit" className="btn btn-indigo mt-2 w-full" disabled={enCours}>
          <LockKeyhole size={18} aria-hidden="true" />
          {enCours ? 'Enregistrement…' : 'Enregistrer et continuer'}
        </button>
      </form>
      <button type="button" className="btn btn-discret btn-sm mt-6" onClick={deconnexion}>
        Se déconnecter
      </button>
    </CadreAcces>
  );
}
