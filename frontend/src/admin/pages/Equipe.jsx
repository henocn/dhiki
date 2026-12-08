import { KeyRound, Pencil, Power, ShieldAlert, UserPlus, Users } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { useToasts } from '../../components/Toasts.jsx';
import { api, erreursParChamp, messageErreur } from '../api.js';
import { Avatar, BoutonCopier, Champ, Confirmation, Erreur, Fenetre, Pastille, SqueletteListe, Vide } from '../composants.jsx';
import { useTitre } from '../contextes.jsx';
import { useDonnees, useMaintenant } from '../hooks.js';
import { BASE, ilYa, libelleRole, prenom, ROLES } from '../outils.js';
import { useSession } from '../session.jsx';

// Choix du rôle avec l'explication de ce que chacun peut faire.
function ChoixRole({ valeur, onChange }) {
  const nom = useId();
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-[0.92rem] font-semibold">Rôle</legend>
      {Object.entries(ROLES).map(([cle, r]) => (
        <label key={cle} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${valeur === cle ? 'border-indigo bg-indigo-tint/50' : 'border-line hover:border-ink-soft'}`}>
          <input type="radio" name={nom} value={cle} checked={valeur === cle} onChange={() => onChange(cle)} className="mt-1 size-4 accent-[var(--indigo)]" />
          <span>
            <span className="block font-semibold">{r.libelle}</span>
            <span className="block text-[0.86rem] text-ink-soft">{r.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

// Affiche un mot de passe temporaire (une seule fois) avec un message prêt à envoyer.
function MotDePasseTemporaire({ utilisateur, motDePasse, onFermer }) {
  const adresse = `${window.location.origin}${BASE}`;
  const message = `Bonjour ${prenom(utilisateur.nom)}, voici ton accès à l’espace équipe DHIKI.\nAdresse : ${adresse}\nEmail : ${utilisateur.email}\nMot de passe temporaire : ${motDePasse}\nTu choisiras ton propre mot de passe à la première connexion.`;
  return (
    <div className="grid gap-5">
      <p className="text-ink-soft">
        Voici le mot de passe temporaire de <strong className="text-ink">{utilisateur.nom}</strong>. Transmets-le de façon sûre (en main propre, par téléphone ou message privé).
      </p>
      <div className="grid gap-3 rounded-(--radius-card) bg-surface-2 p-5">
        <p className="text-[0.86rem] font-medium text-ink-soft">Mot de passe temporaire</p>
        <p className="font-mono text-[1.35rem] font-semibold break-all select-all">{motDePasse}</p>
        <div className="flex flex-wrap gap-2">
          <BoutonCopier texte={motDePasse} libelle="Copier le mot de passe" className="btn btn-indigo btn-sm" />
          <BoutonCopier texte={message} libelle="Copier un message d’invitation" />
        </div>
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-gold-tint px-4 py-3 text-[0.94rem]">
        <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        Ce mot de passe ne sera plus jamais affiché. {prenom(utilisateur.nom)} devra en choisir un nouveau à sa première connexion.
      </p>
      <div className="flex justify-end">
        <button type="button" className="btn btn-contour" onClick={onFermer}>
          C’est noté, fermer
        </button>
      </div>
    </div>
  );
}

// Formulaire d'ajout d'une personne à l'équipe.
function FormulaireInvitation({ onCree, onFermer }) {
  const [f, setF] = useState({ nom: '', email: '', titre: '', role: 'professionnel' });
  const [erreurs, setErreurs] = useState({});
  const [enCours, setEnCours] = useState(false);

  // Met à jour un champ.
  const changer = (champ, valeur) => {
    setF((x) => ({ ...x, [champ]: valeur }));
    setErreurs((e) => ({ ...e, [champ]: undefined }));
  };

  // Crée le compte et transmet le mot de passe temporaire.
  async function envoyer(event) {
    event.preventDefault();
    const e = {};
    if (f.nom.trim().length < 2) e.nom = 'Indique le nom de la personne.';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Cette adresse email ne semble pas valide.';
    if (Object.keys(e).length) return setErreurs(e);
    setEnCours(true);
    try {
      const r = await api.post('/utilisateurs', { nom: f.nom.trim(), email: f.email.trim(), titre: f.titre.trim() || null, role: f.role });
      onCree(r);
    } catch (err) {
      if (err.code === 'EMAIL_TAKEN') setErreurs({ email: 'Un compte existe déjà avec cette adresse.' });
      else {
        const parChamp = erreursParChamp(err);
        setErreurs(Object.keys(parChamp).length ? parChamp : { _: messageErreur(err) });
      }
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="grid gap-4" noValidate>
      <Champ libelle="Nom et prénom" erreur={erreurs.nom}>
        <input className="saisie" value={f.nom} onChange={(e) => changer('nom', e.target.value)} maxLength={80} autoFocus autoComplete="off" />
      </Champ>
      <Champ libelle="Adresse email" erreur={erreurs.email} aide="Elle servira d’identifiant de connexion.">
        <input className="saisie" type="email" value={f.email} onChange={(e) => changer('email', e.target.value)} maxLength={200} autoComplete="off" inputMode="email" />
      </Champ>
      <Champ libelle="Titre" facultatif erreur={erreurs.titre} aide="Affiché avec ses réponses et articles, ex. Psychologue clinicienne.">
        <input className="saisie" value={f.titre} onChange={(e) => changer('titre', e.target.value)} maxLength={80} />
      </Champ>
      <ChoixRole valeur={f.role} onChange={(r) => changer('role', r)} />
      {erreurs._ && (
        <p role="alert" className="font-medium text-clay">
          {erreurs._}
        </p>
      )}
      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-contour" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn btn-indigo" disabled={enCours}>
          {enCours ? 'Création…' : 'Créer le compte'}
        </button>
      </div>
    </form>
  );
}

// Formulaire de modification du nom et du titre.
function FormulaireIdentite({ u, onEnregistrer, onFermer }) {
  const [nom, setNom] = useState(u.nom);
  const [titre, setTitre] = useState(u.titre ?? '');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  // Envoie les changements.
  async function envoyer(event) {
    event.preventDefault();
    if (nom.trim().length < 2) return setErreur('Le nom doit contenir au moins 2 caractères.');
    setEnCours(true);
    try {
      await onEnregistrer({ nom: nom.trim(), titre: titre.trim() || null });
    } catch (e) {
      setErreur(messageErreur(e));
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="grid gap-4">
      <Champ libelle="Nom et prénom">
        <input className="saisie" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} autoFocus />
      </Champ>
      <Champ libelle="Titre" facultatif>
        <input className="saisie" value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={80} />
      </Champ>
      {erreur && (
        <p role="alert" className="font-medium text-clay">
          {erreur}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-contour" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn btn-indigo" disabled={enCours}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}

// Écran de l'équipe : comptes, rôles, invitations, mots de passe.
export default function Equipe() {
  useTitre('Équipe');
  const { utilisateur: moi } = useSession();
  const { notifier } = useToasts();
  const maintenant = useMaintenant(60_000);
  const equipe = useDonnees('/utilisateurs');
  const [invitation, setInvitation] = useState(false);
  const [resultat, setResultat] = useState(null);
  const [identite, setIdentite] = useState(null);
  const [aReinitialiser, setAReinitialiser] = useState(null);
  const [reinit, setReinit] = useState(false);

  // Remplace un compte dans la liste locale.
  const remplacer = (maj) => equipe.modifier((liste) => (liste ?? []).map((x) => (x.id === maj.id ? maj : x)));

  // Modifie un compte (rôle, activation, nom), avec « Annuler » si demandé.
  async function modifier(u, changements, message, { annulable = true } = {}) {
    remplacer({ ...u, ...changements });
    try {
      const maj = await api.patch(`/utilisateurs/${u.id}`, changements);
      remplacer(maj);
      if (message) {
        const inverse = Object.fromEntries(Object.keys(changements).map((k) => [k, u[k]]));
        notifier(message, annulable ? { action: { libelle: 'Annuler', faire: () => modifier(maj, inverse, null) } } : undefined);
      }
      return maj;
    } catch (e) {
      remplacer(u);
      notifier(e.code === 'SELF_ACTION_FORBIDDEN' ? 'Tu ne peux pas faire ça sur ton propre compte.' : messageErreur(e), { erreur: true });
      throw e;
    }
  }

  // Génère un nouveau mot de passe temporaire pour le compte choisi.
  async function reinitialiser() {
    setReinit(true);
    try {
      const r = await api.post(`/utilisateurs/${aReinitialiser.id}/reinitialiser`);
      remplacer({ ...aReinitialiser, ...r.utilisateur });
      setAReinitialiser(null);
      setResultat(r);
    } catch (e) {
      notifier(messageErreur(e), { erreur: true });
    } finally {
      setReinit(false);
    }
  }

  const liste = equipe.data;
  return (
    <div className="mx-auto max-w-[960px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[58ch] text-ink-soft">Les personnes qui ont accès au back-office. Chaque rôle ne voit que ce dont il a besoin.</p>
        <button type="button" className="btn btn-indigo" onClick={() => setInvitation(true)}>
          <UserPlus size={19} aria-hidden="true" />
          Ajouter une personne
        </button>
      </div>

      {!liste ? (
        equipe.erreur ? (
          <Erreur erreur={equipe.erreur} onReessayer={equipe.recharger} />
        ) : (
          <SqueletteListe lignes={4} hauteur="h-24" />
        )
      ) : liste.length === 0 ? (
        <Vide icone={Users} ton="indigo" titre="Personne dans l’équipe" texte="Ajoute une première personne pour l’aider à répondre aux jeunes." />
      ) : (
        <ul className="grid gap-3">
          {liste.map((u) => {
            const cEstMoi = u.id === moi.id;
            return (
              <li key={u.id} className={`carte grid gap-4 p-5 ${u.actif ? '' : 'opacity-75'}`}>
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar nom={u.nom} taille="size-12" className="text-[1rem]" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[1.08rem] font-semibold">
                      {u.nom}
                      {cEstMoi && <Pastille ton="indigo">C’est toi</Pastille>}
                    </p>
                    {u.titre && <p className="text-[0.92rem] text-ink-soft">{u.titre}</p>}
                    <p className="truncate text-[0.9rem] text-ink-soft">{u.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!u.actif ? (
                      <Pastille ton="gris">Désactivé</Pastille>
                    ) : u.motDePasseAChanger ? (
                      <Pastille ton="gold">Doit choisir son mot de passe</Pastille>
                    ) : (
                      <Pastille ton="palm">Actif</Pastille>
                    )}
                  </div>
                </div>
                <p className="text-[0.85rem] text-ink-faint">
                  {u.derniereConnexionLe ? `Dernière connexion ${ilYa(u.derniereConnexionLe, maintenant)}` : 'Ne s’est encore jamais connecté·e'}
                </p>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  {cEstMoi ? (
                    <>
                      <span className="mr-2 text-[0.92rem] text-ink-soft">Rôle : {libelleRole(u.role)}</span>
                      <Link to={`${BASE}/compte`} className="btn btn-contour btn-sm">
                        <KeyRound size={16} aria-hidden="true" />
                        Changer mon mot de passe
                      </Link>
                    </>
                  ) : (
                    <>
                      <label className="mr-1 flex items-center gap-2 text-[0.92rem] font-semibold">
                        Rôle
                        <select
                          className="saisie w-auto py-2 text-[0.95rem] font-normal"
                          value={u.role}
                          onChange={(e) => modifier(u, { role: e.target.value }, `${prenom(u.nom)} est maintenant ${libelleRole(e.target.value)}`).catch(() => {})}
                        >
                          {Object.entries(ROLES).map(([cle, r]) => (
                            <option key={cle} value={cle}>
                              {r.libelle}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button type="button" className="btn btn-discret btn-sm" onClick={() => setIdentite(u)}>
                        <Pencil size={16} aria-hidden="true" />
                        Modifier
                      </button>
                      <button type="button" className="btn btn-discret btn-sm" onClick={() => setAReinitialiser(u)} disabled={!u.actif}>
                        <KeyRound size={16} aria-hidden="true" />
                        Nouveau mot de passe
                      </button>
                      <button
                        type="button"
                        className={`btn btn-discret btn-sm sm:ml-auto ${u.actif ? 'text-clay' : ''}`}
                        onClick={() => modifier(u, { actif: !u.actif }, u.actif ? `Compte de ${prenom(u.nom)} désactivé` : `Compte de ${prenom(u.nom)} réactivé`).catch(() => {})}
                      >
                        <Power size={16} aria-hidden="true" />
                        {u.actif ? 'Désactiver' : 'Réactiver'}
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Fenetre ouvert={invitation} onFermer={() => setInvitation(false)} titre="Ajouter une personne" largeur="max-w-[600px]">
        {invitation && (
          <FormulaireInvitation
            onFermer={() => setInvitation(false)}
            onCree={(r) => {
              setInvitation(false);
              equipe.recharger();
              setResultat(r);
            }}
          />
        )}
      </Fenetre>

      <Fenetre ouvert={Boolean(resultat)} onFermer={() => setResultat(null)} titre="Compte prêt" largeur="max-w-[560px]">
        {resultat && <MotDePasseTemporaire utilisateur={resultat.utilisateur} motDePasse={resultat.motDePasseTemporaire} onFermer={() => setResultat(null)} />}
      </Fenetre>

      <Fenetre ouvert={Boolean(identite)} onFermer={() => setIdentite(null)} titre="Modifier le compte" largeur="max-w-[520px]">
        {identite && (
          <FormulaireIdentite
            u={identite}
            onFermer={() => setIdentite(null)}
            onEnregistrer={async (changements) => {
              await modifier(identite, changements, 'Compte modifié', { annulable: false });
              setIdentite(null);
            }}
          />
        )}
      </Fenetre>

      <Confirmation
        ouvert={Boolean(aReinitialiser)}
        titre="Créer un nouveau mot de passe ?"
        texte={`${aReinitialiser?.nom ?? ''} sera déconnecté·e de tous ses appareils et recevra un mot de passe temporaire, que tu devras lui transmettre.`}
        libelle="Créer le mot de passe"
        ton="indigo"
        enCours={reinit}
        onConfirmer={reinitialiser}
        onFermer={() => setAReinitialiser(null)}
      />
    </div>
  );
}
