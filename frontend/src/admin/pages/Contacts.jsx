import { ExternalLink, Pencil, Phone, PhoneCall, Plus, Power, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useToasts } from '../../components/Toasts.jsx';
import { api, erreursParChamp, messageErreur } from '../api.js';
import { Champ, Confirmation, Erreur, Fenetre, Interrupteur, Pastille, SqueletteListe, Vide } from '../composants.jsx';
import { useTitre } from '../contextes.jsx';
import { useDonnees } from '../hooks.js';
import { dateCourte } from '../outils.js';

const PAYS = [
  ['TG', 'Togo'],
  ['BJ', 'Bénin'],
  ['GH', 'Ghana'],
  ['BF', 'Burkina Faso'],
  ['CI', 'Côte d’Ivoire'],
  ['SN', 'Sénégal'],
  ['FR', 'France'],
];

const NOUVEAU = { codePays: 'TG', ville: '', nom: '', description: '', telephone: '', lien: '', verifie: false, actif: true, ordre: 0 };

// Corps complet attendu par l'API (le PUT remplace tout).
function corpsContact(c) {
  return {
    codePays: c.codePays || 'TG',
    ville: c.ville?.trim() || null,
    nom: c.nom.trim(),
    description: c.description?.trim() || null,
    telephone: c.telephone?.trim() || null,
    lien: c.lien?.trim() || null,
    verifie: Boolean(c.verifie),
    actif: Boolean(c.actif),
    ordre: Number.isFinite(Number(c.ordre)) ? Number(c.ordre) : 0,
  };
}

// Pastille d'état : visible sur le site, à vérifier ou désactivé.
function EtatContact({ c }) {
  if (!c.actif) return <Pastille ton="gris">Désactivé</Pastille>;
  if (!c.verifie) return <Pastille ton="gold">À vérifier, pas encore visible</Pastille>;
  return <Pastille ton="palm">Visible sur le site</Pastille>;
}

// Formulaire d'ajout ou de modification d'un contact.
function FormulaireContact({ contact, onEnregistrer, onFermer }) {
  const [c, setC] = useState(() => ({ ...NOUVEAU, ...contact, ville: contact?.ville ?? '', description: contact?.description ?? '', telephone: contact?.telephone ?? '', lien: contact?.lien ?? '' }));
  const [erreurs, setErreurs] = useState({});
  const [enCours, setEnCours] = useState(false);
  const paysConnu = PAYS.some(([code]) => code === c.codePays);

  // Met à jour un champ.
  const changer = (champ, valeur) => {
    setC((x) => ({ ...x, [champ]: valeur }));
    setErreurs((e) => ({ ...e, [champ]: undefined }));
  };

  // Vérifie puis envoie le formulaire.
  async function envoyer(event) {
    event.preventDefault();
    const e = {};
    if (c.nom.trim().length < 2) e.nom = 'Indique le nom du service ou de la personne.';
    if (!c.telephone.trim() && !c.lien.trim()) e.telephone = 'Indique au moins un numéro de téléphone ou un lien.';
    if (c.telephone.trim() && !/^\+?[0-9 ().-]{3,20}$/.test(c.telephone.trim())) e.telephone = 'Le numéro ne peut contenir que des chiffres, des espaces et + ( ) . -';
    if (c.lien.trim() && !/^(https?:\/\/|tel:|mailto:)/i.test(c.lien.trim())) e.lien = 'Le lien doit commencer par https://, tel: ou mailto:';
    if (Object.keys(e).length) return setErreurs(e);
    setEnCours(true);
    try {
      await onEnregistrer(corpsContact(c));
    } catch (err) {
      const parChamp = erreursParChamp(err);
      setErreurs(Object.keys(parChamp).length ? parChamp : { _: messageErreur(err) });
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="grid gap-4" noValidate>
      <Champ libelle="Nom" erreur={erreurs.nom} aide="Par exemple : CPASE, centre psychosocial">
        <input className="saisie" value={c.nom} onChange={(e) => changer('nom', e.target.value)} maxLength={120} autoFocus />
      </Champ>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ libelle="Téléphone" erreur={erreurs.telephone} aide="Avec l’indicatif, ex. +228 90 00 00 00">
          <input className="saisie" type="tel" value={c.telephone} onChange={(e) => changer('telephone', e.target.value)} maxLength={25} inputMode="tel" />
        </Champ>
        <Champ libelle="Lien" facultatif erreur={erreurs.lien} aide="Site web, mailto: ou tel:">
          <input className="saisie" value={c.lien} onChange={(e) => changer('lien', e.target.value)} maxLength={500} inputMode="url" placeholder="https://" />
        </Champ>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ libelle="Ville" facultatif erreur={erreurs.ville}>
          <input className="saisie" value={c.ville} onChange={(e) => changer('ville', e.target.value)} maxLength={80} placeholder="Lomé" />
        </Champ>
        <Champ libelle="Pays" erreur={erreurs.codePays}>
          <select className="saisie" value={c.codePays} onChange={(e) => changer('codePays', e.target.value)}>
            {PAYS.map(([code, nom]) => (
              <option key={code} value={code}>
                {nom}
              </option>
            ))}
            {!paysConnu && <option value={c.codePays}>{c.codePays}</option>}
          </select>
        </Champ>
      </div>
      <Champ libelle="Description" facultatif erreur={erreurs.description} aide="Ce que propose ce contact, ses horaires… (500 caractères au plus)">
        <textarea className="saisie min-h-[90px] resize-y" value={c.description} onChange={(e) => changer('description', e.target.value)} maxLength={500} />
      </Champ>
      <div className="grid gap-4 rounded-2xl bg-surface-2 p-4">
        <Interrupteur coche={c.verifie} onChange={(v) => changer('verifie', v)} libelle="J’ai vérifié ce contact" description="Seuls les contacts vérifiés apparaissent sur le site. Pense à revérifier de temps en temps." />
        <Interrupteur coche={c.actif} onChange={(v) => changer('actif', v)} libelle="Afficher sur le site" description="Désactive-le s’il ne répond plus, sans le supprimer." />
      </div>
      <Champ libelle="Position dans la liste" aide="0 = en premier. Les contacts sont triés par pays, puis par position.">
        <input className="saisie w-32" type="number" min={0} max={10000} value={c.ordre} onChange={(e) => changer('ordre', e.target.value)} />
      </Champ>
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
          {enCours ? 'Enregistrement…' : contact?.id ? 'Enregistrer' : 'Ajouter le contact'}
        </button>
      </div>
    </form>
  );
}

// Écran des contacts d'urgence affichés aux jeunes.
export default function Contacts() {
  useTitre('Contacts d’urgence');
  const { notifier } = useToasts();
  const contacts = useDonnees('/contacts-urgence');
  const [edition, setEdition] = useState(null);
  const [aSupprimer, setASupprimer] = useState(null);
  const [suppression, setSuppression] = useState(false);

  // Remplace un contact dans la liste locale.
  const remplacer = (maj) => contacts.modifier((liste) => (liste ?? []).map((x) => (x.id === maj.id ? maj : x)));

  // Crée ou met à jour un contact (l'erreur remonte au formulaire).
  async function enregistrer(corps) {
    if (edition?.id) {
      remplacer(await api.put(`/contacts-urgence/${edition.id}`, corps));
      notifier('Contact enregistré');
    } else {
      await api.post('/contacts-urgence', corps);
      contacts.recharger();
      notifier('Contact ajouté');
    }
    setEdition(null);
  }

  // Active ou désactive un contact, avec « Annuler ».
  async function basculerActif(c, { annulation = false } = {}) {
    remplacer({ ...c, actif: !c.actif });
    try {
      const maj = await api.put(`/contacts-urgence/${c.id}`, corpsContact({ ...c, actif: !c.actif }));
      remplacer(maj);
      if (!annulation) notifier(maj.actif ? 'Contact réactivé' : 'Contact désactivé', { action: { libelle: 'Annuler', faire: () => basculerActif(maj, { annulation: true }) } });
    } catch (e) {
      remplacer(c);
      notifier(messageErreur(e), { erreur: true });
    }
  }

  // Supprime définitivement le contact choisi.
  async function supprimer() {
    setSuppression(true);
    try {
      await api.delete(`/contacts-urgence/${aSupprimer.id}`);
      contacts.modifier((liste) => liste.filter((x) => x.id !== aSupprimer.id));
      notifier('Contact supprimé');
      setASupprimer(null);
    } catch (e) {
      notifier(messageErreur(e), { erreur: true });
    } finally {
      setSuppression(false);
    }
  }

  const liste = contacts.data;
  const visibles = liste?.filter((c) => c.actif && c.verifie).length ?? 0;

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[58ch] text-ink-soft">Les numéros proposés aux jeunes dans la fenêtre « J’ai besoin d’aide ». Seuls les contacts vérifiés et actifs apparaissent sur le site.</p>
        <button type="button" className="btn btn-indigo" onClick={() => setEdition({})}>
          <Plus size={19} aria-hidden="true" />
          Ajouter un contact
        </button>
      </div>

      {!liste ? (
        contacts.erreur ? (
          <Erreur erreur={contacts.erreur} onReessayer={contacts.recharger} />
        ) : (
          <SqueletteListe lignes={4} hauteur="h-24" />
        )
      ) : liste.length === 0 ? (
        <Vide icone={Phone} ton="indigo" titre="Aucun contact pour l’instant" texte="Ajoute les numéros d’écoute et d’urgence vers lesquels orienter les jeunes.">
          <button type="button" className="btn btn-indigo btn-sm" onClick={() => setEdition({})}>
            <Plus size={17} aria-hidden="true" />
            Ajouter un contact
          </button>
        </Vide>
      ) : (
        <div className="grid gap-3">
          <p className="text-[0.88rem] text-ink-soft">
            {visibles} {visibles > 1 ? 'contacts visibles' : 'contact visible'} sur le site, sur {liste.length}.
          </p>
          <ul className="grid gap-3">
            {liste.map((c) => (
              <li key={c.id} className={`carte grid gap-3 p-5 ${c.actif ? '' : 'opacity-75'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[1.1rem] font-semibold">{c.nom}</p>
                    <p className="text-[0.9rem] text-ink-soft">{[c.ville, PAYS.find(([code]) => code === c.codePays)?.[1] ?? c.codePays].filter(Boolean).join(', ')}</p>
                  </div>
                  <EtatContact c={c} />
                </div>
                {c.description && <p className="text-[0.95rem] text-ink-soft">{c.description}</p>}
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
                  {c.telephone && (
                    <a href={`tel:${c.telephone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 font-semibold text-indigo">
                      <PhoneCall size={16} aria-hidden="true" />
                      {c.telephone}
                    </a>
                  )}
                  {c.lien && (
                    <a href={c.lien} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1.5 font-semibold text-indigo">
                      <ExternalLink size={16} aria-hidden="true" />
                      <span className="truncate">{c.lien.replace(/^https?:\/\//, '')}</span>
                    </a>
                  )}
                </div>
                {c.verifie && c.verifieLe && <p className="text-[0.82rem] text-ink-faint">Vérifié le {dateCourte(c.verifieLe)}</p>}
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <button type="button" className="btn btn-contour btn-sm" onClick={() => setEdition(c)}>
                    <Pencil size={16} aria-hidden="true" />
                    Modifier
                  </button>
                  <button type="button" className="btn btn-discret btn-sm" onClick={() => basculerActif(c)}>
                    <Power size={16} aria-hidden="true" />
                    {c.actif ? 'Désactiver' : 'Réactiver'}
                  </button>
                  <button type="button" className="btn btn-discret btn-sm ml-auto text-clay" onClick={() => setASupprimer(c)}>
                    <Trash2 size={16} aria-hidden="true" />
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Fenetre ouvert={Boolean(edition)} onFermer={() => setEdition(null)} titre={edition?.id ? 'Modifier le contact' : 'Ajouter un contact'} largeur="max-w-[640px]">
        {edition && <FormulaireContact contact={edition} onEnregistrer={enregistrer} onFermer={() => setEdition(null)} />}
      </Fenetre>
      <Confirmation
        ouvert={Boolean(aSupprimer)}
        titre="Supprimer ce contact ?"
        texte={`« ${aSupprimer?.nom ?? ''} » sera effacé pour de bon. Pour le retirer du site sans le perdre, utilise plutôt « Désactiver ».`}
        libelle="Supprimer définitivement"
        enCours={suppression}
        onConfirmer={supprimer}
        onFermer={() => setASupprimer(null)}
      />
    </div>
  );
}
