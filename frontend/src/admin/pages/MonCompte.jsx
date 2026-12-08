import { LockKeyhole, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useToasts } from '../../components/Toasts.jsx';
import { useTheme } from '../../lib/theme.js';
import { messageErreur } from '../api.js';
import { Avatar, Info, Pastille } from '../composants.jsx';
import { useTitre } from '../contextes.jsx';
import { libelleRole, ROLES } from '../outils.js';
import { useSession } from '../session.jsx';
import { AlerteFormulaire, ChampMotDePasse } from './Connexion.jsx';

// Formulaire de changement de mot de passe.
function ChangerMotDePasse() {
  const { changerMotDePasse } = useSession();
  const { notifier } = useToasts();
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  // Vérifie et enregistre le nouveau mot de passe.
  async function envoyer(event) {
    event.preventDefault();
    setErreur('');
    if (nouveau.length < 10) return setErreur('Le nouveau mot de passe doit contenir au moins 10 caractères.');
    if (nouveau !== confirmation) return setErreur('Les deux nouveaux mots de passe ne sont pas identiques.');
    if (nouveau === actuel) return setErreur('Le nouveau mot de passe doit être différent de l’actuel.');
    setEnCours(true);
    try {
      await changerMotDePasse(actuel, nouveau);
      setActuel('');
      setNouveau('');
      setConfirmation('');
      notifier('Mot de passe changé. Tes autres appareils ont été déconnectés.');
    } catch (e) {
      setErreur(e.code === 'INVALID_PASSWORD' ? 'Ton mot de passe actuel est incorrect.' : messageErreur(e));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <section className="carte grid gap-5 p-5 sm:p-7" aria-labelledby="titre-mdp">
      <div>
        <h2 id="titre-mdp" className="text-[1.35rem] font-bold">
          Changer de mot de passe
        </h2>
        <p className="mt-1 text-ink-soft">Tu resteras connecté·e ici ; tes autres appareils seront déconnectés.</p>
      </div>
      <AlerteFormulaire>{erreur}</AlerteFormulaire>
      <form onSubmit={envoyer} className="grid max-w-[440px] gap-4">
        <ChampMotDePasse libelle="Mot de passe actuel" valeur={actuel} onChange={setActuel} autoComplete="current-password" />
        <ChampMotDePasse libelle="Nouveau mot de passe" valeur={nouveau} onChange={setNouveau} autoComplete="new-password" aide="Au moins 10 caractères. Une phrase facile à retenir marche très bien." />
        <ChampMotDePasse libelle="Confirme le nouveau mot de passe" valeur={confirmation} onChange={setConfirmation} autoComplete="new-password" />
        <button type="submit" className="btn btn-indigo w-fit" disabled={enCours}>
          <LockKeyhole size={18} aria-hidden="true" />
          {enCours ? 'Enregistrement…' : 'Changer le mot de passe'}
        </button>
      </form>
    </section>
  );
}

// Écran « Mon compte » : identité, rôle, apparence et mot de passe.
export default function MonCompte() {
  useTitre('Mon compte');
  const { utilisateur } = useSession();
  const { theme, basculer } = useTheme();
  return (
    <div className="mx-auto grid max-w-[760px] gap-5">
      <section className="carte grid gap-5 p-5 sm:p-7" aria-label="Mon profil">
        <div className="flex items-center gap-4">
          <Avatar nom={utilisateur.nom} taille="size-14" className="text-[1.1rem]" />
          <div className="min-w-0">
            <p className="font-display text-[1.4rem] font-bold">{utilisateur.nom}</p>
            {utilisateur.titre && <p className="text-ink-soft">{utilisateur.titre}</p>}
          </div>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          <Info libelle="Adresse email">{utilisateur.email}</Info>
          <Info libelle="Rôle">
            <Pastille ton="indigo">{libelleRole(utilisateur.role)}</Pastille>
            <span className="mt-1 block text-[0.88rem] font-normal text-ink-soft">{ROLES[utilisateur.role]?.description}</span>
          </Info>
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <p className="text-ink-soft">Apparence : mode {theme === 'nuit' ? 'nuit' : 'jour'}</p>
          <button type="button" className="btn btn-contour btn-sm" onClick={basculer}>
            {theme === 'nuit' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            {theme === 'nuit' ? 'Passer en mode jour' : 'Passer en mode nuit'}
          </button>
        </div>
      </section>
      <ChangerMotDePasse />
    </div>
  );
}
