import { Check, EyeOff, PartyPopper, Pencil, Quote, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useToasts } from '../../components/Toasts.jsx';
import { adminApi, api, erreursParChamp, messageErreur } from '../api.js';
import { Champ, Confirmation, Erreur, Filtres, PastilleStatut, SqueletteListe, Vide, VoirPlus } from '../composants.jsx';
import { useActionAnnulable, useCompteurs, useTitre } from '../contextes.jsx';
import { useListe, useMaintenant, useParametre } from '../hooks.js';
import { dateCourte, ilYa } from '../outils.js';

const FILTRES = [
  { valeur: 'brouillon', libelle: 'À modérer' },
  { valeur: 'publie', libelle: 'En ligne' },
  { valeur: 'archive', libelle: 'Retirés' },
  { valeur: 'toutes', libelle: 'Tous' },
];

const STATUT_APRES = { publier: 'publie', archiver: 'archive' };

// Indique si un statut fait partie du filtre affiché.
function correspond(filtre, statut) {
  if (filtre === 'toutes') return true;
  if (filtre === 'brouillon') return statut === 'brouillon' || statut === 'relecture';
  return filtre === statut;
}

// Formulaire de correction d'un témoignage (citation et signature).
function Correction({ t, onEnregistrer, onAnnuler }) {
  const [citation, setCitation] = useState(t.citation);
  const [auteur, setAuteur] = useState(t.auteurLibelle);
  const [erreurs, setErreurs] = useState({});
  const [enCours, setEnCours] = useState(false);

  // Envoie uniquement les champs modifiés.
  async function envoyer(event) {
    event.preventDefault();
    const corps = {};
    if (citation.trim() !== t.citation) corps.citation = citation.trim();
    if (auteur.trim() !== t.auteurLibelle) corps.auteurLibelle = auteur.trim();
    if (!Object.keys(corps).length) return onAnnuler();
    setEnCours(true);
    try {
      await onEnregistrer(corps);
    } catch (e) {
      const parChamp = erreursParChamp(e);
      setErreurs(Object.keys(parChamp).length ? parChamp : { _: messageErreur(e) });
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="grid gap-4">
      <Champ libelle="Témoignage" erreur={erreurs.citation} aide="Entre 20 et 1 200 caractères. Corrige seulement l’orthographe ou ce qui permettrait de reconnaître la personne.">
        <textarea className="saisie min-h-[140px] resize-y" value={citation} onChange={(e) => setCitation(e.target.value)} maxLength={1200} autoFocus />
      </Champ>
      <Champ libelle="Signature" erreur={erreurs.auteurLibelle} aide="Par exemple : Edem, 20 ans · Lomé">
        <input className="saisie" value={auteur} onChange={(e) => setAuteur(e.target.value)} maxLength={80} />
      </Champ>
      {erreurs._ && (
        <p role="alert" className="font-medium text-clay">
          {erreurs._}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-indigo btn-sm" disabled={enCours}>
          {enCours ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" className="btn btn-discret btn-sm" onClick={onAnnuler}>
          Annuler
        </button>
      </div>
    </form>
  );
}

// Carte d'un témoignage avec ses actions.
function CarteTemoignage({ t, maintenant, onAction, onCorriger, onSupprimer }) {
  const [edition, setEdition] = useState(false);
  const aModerer = t.statut === 'brouillon' || t.statut === 'relecture';
  return (
    <article className="carte grid gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <PastilleStatut type="temoignage" statut={t.statut} />
        {t.rubrique && <span className="etiquette bg-surface-2 text-ink-soft">{t.rubrique.nom}</span>}
        <span className="ml-auto text-[0.86rem] text-ink-faint">{ilYa(t.creeLe, maintenant)}</span>
      </div>

      {edition ? (
        <Correction
          t={t}
          onAnnuler={() => setEdition(false)}
          onEnregistrer={async (corps) => {
            await onCorriger(t, corps);
            setEdition(false);
          }}
        />
      ) : (
        <>
          <blockquote>
            <p className="font-quote text-[1.45rem] leading-snug sm:text-[1.6rem]">« {t.citation} »</p>
            <footer className="mt-2 font-semibold text-ink-soft">— {t.auteurLibelle}</footer>
          </blockquote>
          <p className="text-[0.86rem] text-ink-soft">
            {t.origine === 'visiteur'
              ? `Déposé sur le site${t.consentementDonneLe ? ` · accord de publication donné le ${dateCourte(t.consentementDonneLe)}` : ''}`
              : 'Ajouté par l’équipe'}
          </p>
        </>
      )}

      {!edition && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {(aModerer || t.statut === 'archive') && (
            <button type="button" className="btn btn-indigo btn-sm" onClick={() => onAction(t, 'publier')}>
              <Check size={17} aria-hidden="true" />
              Publier
            </button>
          )}
          {aModerer && (
            <button type="button" className="btn btn-contour btn-sm" onClick={() => onAction(t, 'archiver')}>
              <EyeOff size={17} aria-hidden="true" />
              Ne pas publier
            </button>
          )}
          {t.statut === 'publie' && (
            <button type="button" className="btn btn-contour btn-sm" onClick={() => onAction(t, 'archiver')}>
              <EyeOff size={17} aria-hidden="true" />
              Retirer du site
            </button>
          )}
          <button type="button" className="btn btn-discret btn-sm" onClick={() => setEdition(true)}>
            <Pencil size={16} aria-hidden="true" />
            Corriger
          </button>
          {t.statut === 'archive' && (
            <button type="button" className="btn btn-discret btn-sm ml-auto text-clay" onClick={() => onSupprimer(t)}>
              <Trash2 size={16} aria-hidden="true" />
              Supprimer définitivement
            </button>
          )}
        </div>
      )}
      {!edition && aModerer && t.origine === 'visiteur' && <p className="-mt-2 text-[0.8rem] text-ink-faint">Publier confirme que l’accord de la personne a bien été vérifié.</p>}
    </article>
  );
}

// Écran de modération des témoignages.
export default function Temoignages() {
  useTitre('Témoignages');
  const { notifier } = useToasts();
  const { lancer } = useActionAnnulable();
  const compteurs = useCompteurs();
  const maintenant = useMaintenant(60_000);
  const [statut, setStatut] = useParametre('statut', 'brouillon');
  const liste = useListe(`/temoignages?statut=${statut}`);
  const [aSupprimer, setASupprimer] = useState(null);
  const [suppression, setSuppression] = useState(false);

  // Publier ou retirer : appliqué tout de suite, envoyé après quelques secondes (« Annuler » possible).
  const agir = useCallback(
    (t, action) => {
      const nouveau = STATUT_APRES[action];
      let annuler;
      if (correspond(statut, nouveau)) {
        liste.remplacer({ ...t, statut: nouveau });
        annuler = () => liste.remplacer(t);
      } else annuler = liste.retirer(t.id);
      lancer({
        message: action === 'publier' ? 'Témoignage publié' : t.statut === 'publie' ? 'Témoignage retiré du site' : 'Témoignage mis de côté',
        executer: (options) => adminApi(`/temoignages/${t.id}`, { method: 'PATCH', body: { action }, ...options }),
        annuler,
        apres: compteurs.recharger,
        echec: (erreur) => erreur.code === 'INVALID_TRANSITION' && liste.recharger(),
      });
    },
    [statut, liste, lancer, compteurs.recharger],
  );

  // Corrige le texte ou la signature (l'erreur remonte au formulaire).
  const corriger = useCallback(
    async (t, corps) => {
      const maj = await api.patch(`/temoignages/${t.id}`, { action: 'modifier', ...corps });
      liste.remplacer(maj);
      notifier('Témoignage corrigé');
    },
    [liste, notifier],
  );

  // Supprime définitivement le témoignage choisi.
  async function supprimer() {
    setSuppression(true);
    try {
      await api.delete(`/temoignages/${aSupprimer.id}`);
      liste.retirer(aSupprimer.id);
      notifier('Témoignage supprimé');
      setASupprimer(null);
    } catch (erreur) {
      notifier(messageErreur(erreur), { erreur: true });
    } finally {
      setSuppression(false);
    }
  }

  const items = liste.items;
  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-5 grid gap-3">
        <p className="text-ink-soft">Les témoignages déposés par les jeunes attendent ta relecture avant d’apparaître sur le site.</p>
        <Filtres label="Filtrer les témoignages" options={FILTRES} valeur={statut} onChange={setStatut} />
      </div>
      {items === null ? (
        liste.erreur ? (
          <Erreur erreur={liste.erreur} onReessayer={liste.recharger} />
        ) : (
          <SqueletteListe lignes={3} hauteur="h-48" />
        )
      ) : items.length === 0 ? (
        statut === 'brouillon' ? (
          <Vide icone={PartyPopper} titre="Rien à modérer, tout est à jour" texte="Les nouveaux témoignages apparaîtront ici dès qu’un·e jeune en dépose un." />
        ) : (
          <Vide icone={Quote} ton="indigo" titre="Aucun témoignage ici" texte="Change de filtre pour voir les autres témoignages." />
        )
      ) : (
        <div className="grid gap-4">
          {statut === 'brouillon' && (
            <p className="text-[0.88rem] text-ink-soft" aria-live="polite">
              {liste.total} {liste.total > 1 ? 'témoignages' : 'témoignage'} à relire, les plus anciens d’abord.
            </p>
          )}
          {items.map((t) => (
            <CarteTemoignage key={t.id} t={t} maintenant={maintenant} onAction={agir} onCorriger={corriger} onSupprimer={setASupprimer} />
          ))}
          <VoirPlus liste={liste} mot="témoignage" />
        </div>
      )}
      <Confirmation
        ouvert={Boolean(aSupprimer)}
        titre="Supprimer ce témoignage ?"
        texte="Il sera effacé pour de bon et ne pourra pas être récupéré. Pour simplement le cacher, il suffit de le laisser dans « Retirés »."
        libelle="Supprimer définitivement"
        enCours={suppression}
        onConfirmer={supprimer}
        onFermer={() => setASupprimer(null)}
      />
    </div>
  );
}

