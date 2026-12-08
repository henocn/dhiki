import { Clock, Lock, MessageCircle, PartyPopper, UserRoundCheck } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useToasts } from '../../components/Toasts.jsx';
import { adminApi, api, messageErreur } from '../api.js';
import { Erreur, Filtres, PastilleStatut, SqueletteListe, Vide, VoirPlus, VueDivisee } from '../composants.jsx';
import { useActionAnnulable, useCompteurs, useTitre } from '../contextes.jsx';
import { suivantDe, useDonnees, useListe, useMaintenant, useParametre, useRaccourcis, useSelection, voisin } from '../hooks.js';
import { BASE, duree, ilYa } from '../outils.js';
import { useSession } from '../session.jsx';
import DetailQuestion from './DetailQuestion.jsx';

const FILTRES = {
  publiques: [
    { valeur: 'en_attente', libelle: 'À modérer' },
    { valeur: 'publiee', libelle: 'En ligne sans réponse' },
    { valeur: 'repondue', libelle: 'Répondues' },
    { valeur: 'rejetee', libelle: 'Non publiées' },
    { valeur: 'toutes', libelle: 'Toutes' },
  ],
  confidentielles: [
    { valeur: 'a_traiter', libelle: 'À traiter' },
    { valeur: 'repondue', libelle: 'Répondues' },
    { valeur: 'close', libelle: 'Closes' },
    { valeur: 'toutes', libelle: 'Toutes' },
  ],
};

const STATUT_APRES = { publier: 'publiee', rejeter: 'rejetee', clore: 'close' };
const MESSAGES = { publier: 'Question publiée', rejeter: 'Question retirée', clore: 'Question close' };

// Indique si un statut fait partie du filtre affiché.
function correspond(filtre, statut) {
  if (filtre === 'toutes') return true;
  if (filtre === 'a_traiter') return statut === 'en_attente' || statut === 'attribuee';
  return filtre === statut;
}

// Carte compacte d'une question dans la liste.
function CarteQuestion({ q, conf, active, maintenant, moi, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={`w-full cursor-pointer rounded-(--radius-card) border bg-surface p-4 text-left transition-shadow hover:shadow-soft ${active ? 'border-indigo ring-2 ring-indigo/25' : 'border-line'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PastilleStatut type={conf ? 'confidentielle' : 'publique'} statut={q.statut} />
        <span className={`flex items-center gap-1 text-[0.85rem] ${conf && q.heuresAttente >= 48 && !['repondue', 'close'].includes(q.statut) ? 'font-semibold text-clay' : 'text-ink-faint'}`}>
          <Clock size={14} aria-hidden="true" />
          {conf && !['repondue', 'close'].includes(q.statut) ? `attend depuis ${duree(q.heuresAttente)}` : ilYa(q.creeLe, maintenant)}
        </span>
      </div>
      <p className="mt-2.5 line-clamp-3 leading-snug">{q.contenu}</p>
      <p className="mt-2 flex items-center gap-1.5 text-[0.85rem] text-ink-soft">
        {conf ? (
          q.attribueeA ? (
            <>
              <UserRoundCheck size={14} aria-hidden="true" />
              {q.attribueeAId === moi ? 'Attribuée à toi' : `Attribuée à ${q.attribueeA}`}
            </>
          ) : (
            'Personne ne s’en occupe encore'
          )
        ) : (
          q.pseudo || 'Anonyme'
        )}
      </p>
    </button>
  );
}

// Écran d'un type de questions (publiques ou confidentielles) : liste + détail.
function VueQuestions({ type }) {
  const conf = type === 'confidentielles';
  const typeStatut = conf ? 'confidentielle' : 'publique';
  const { peut, utilisateur } = useSession();
  const { notifier } = useToasts();
  const { lancer } = useActionAnnulable();
  const compteurs = useCompteurs();
  const maintenant = useMaintenant();
  const [statut, setStatut] = useParametre('statut', conf ? 'a_traiter' : 'en_attente');
  const liste = useListe(`/questions/${type}?statut=${statut}`);
  const { courant, selectionner } = useSelection(liste.items);
  const brouillons = useRef(new Map());

  const ia = useDonnees('/ia');
  const [iaCoupee, setIaCoupee] = useState(false);
  const iaDisponible = Boolean(ia.data?.disponible) && !iaCoupee;

  const equipe = useDonnees(conf && peut('utilisateurs') ? '/utilisateurs' : null);
  const destinataires = useMemo(() => {
    const moi = { id: utilisateur.id, libelle: `Moi (${utilisateur.nom})` };
    const autres = (equipe.data ?? [])
      .filter((u) => u.actif && u.id !== utilisateur.id && (u.role === 'admin' || u.role === 'professionnel'))
      .map((u) => ({ id: u.id, libelle: u.titre ? `${u.nom} · ${u.titre}` : u.nom }));
    return [moi, ...autres];
  }, [equipe.data, utilisateur]);

  // Retire la question de la liste si elle ne correspond plus au filtre (et passe à la suivante), sinon la met à jour.
  const appliquer = useCallback(
    (q, maj) => {
      if (correspond(statut, maj.statut)) {
        liste.remplacer(maj);
        return () => liste.remplacer(q);
      }
      const prochain = suivantDe(liste.items, q.id);
      const remettre = liste.retirer(q.id);
      selectionner(prochain?.id ?? null);
      return () => {
        remettre();
        selectionner(q.id);
      };
    },
    [statut, liste, selectionner],
  );

  // Publier, retirer ou clore : appliqué tout de suite, envoyé après quelques secondes (« Annuler » possible).
  const differee = useCallback(
    (q, action) => {
      const annuler = appliquer(q, { ...q, statut: STATUT_APRES[action] });
      lancer({
        message: MESSAGES[action],
        executer: (options) => adminApi(`/questions/${type}/${q.id}`, { method: 'PATCH', body: { action }, ...options }),
        annuler,
        apres: compteurs.recharger,
        echec: (erreur) => erreur.code === 'INVALID_TRANSITION' && liste.recharger(),
      });
    },
    [appliquer, lancer, type, compteurs.recharger, liste],
  );

  // Envoie une réponse (ou une correction) ; l'erreur remonte à l'éditeur pour garder le texte.
  const repondre = useCallback(
    async (q, reponse) => {
      const action = !conf && q.statut === 'repondue' ? 'modifierReponse' : 'repondre';
      const maj = await api.patch(`/questions/${type}/${q.id}`, { action, reponse });
      appliquer(q, maj);
      compteurs.recharger();
      notifier(conf ? 'Réponse envoyée' : action === 'modifierReponse' ? 'Réponse corrigée' : 'Réponse publiée');
    },
    [conf, type, appliquer, compteurs, notifier],
  );

  // Attribue une question confidentielle (null = personne), avec « Annuler ».
  const attribuer = useCallback(
    async (q, utilisateurId, { annulation = false } = {}) => {
      try {
        const maj = await api.patch(`/questions/${type}/${q.id}`, { action: 'attribuer', utilisateurId });
        appliquer(q, maj);
        if (!annulation) {
          const nom = utilisateurId === utilisateur.id ? 'toi' : maj.attribueeA;
          notifier(utilisateurId ? `Attribuée à ${nom}` : 'Attribution retirée', {
            action: { libelle: 'Annuler', faire: () => attribuer(maj, q.attribueeAId ?? null, { annulation: true }) },
          });
        }
      } catch (erreur) {
        notifier(erreur.code === 'INVALID_ASSIGNEE' ? 'Cette personne ne peut pas recevoir de questions confidentielles.' : messageErreur(erreur), { erreur: true });
      }
    },
    [type, appliquer, notifier, utilisateur.id],
  );

  const items = liste.items;
  useRaccourcis({
    j: () => items?.length && selectionner(voisin(items, courant?.id, 1)?.id),
    k: () => items?.length && selectionner(voisin(items, courant?.id, -1)?.id),
    Enter: () => !courant && items?.length && selectionner(items[0].id),
    Escape: () => selectionner(null),
  });

  const index = courant ? items.indexOf(courant) : -1;
  const suivante = index >= 0 && items[index + 1] ? () => selectionner(items[index + 1].id) : null;
  const fileDAttente = statut === 'en_attente' || statut === 'a_traiter';

  const contenuListe =
    items === null ? (
      liste.erreur ? (
        <Erreur erreur={liste.erreur} onReessayer={liste.recharger} />
      ) : (
        <SqueletteListe lignes={5} hauteur="h-28" />
      )
    ) : items.length === 0 ? (
      <Vide
        icone={fileDAttente ? PartyPopper : conf ? Lock : MessageCircle}
        titre={fileDAttente ? 'Rien à traiter, tout est à jour' : 'Aucune question ici'}
        texte={fileDAttente ? 'Toutes les questions ont été traitées. Merci pour ta présence auprès des jeunes.' : 'Change de filtre pour voir les autres questions.'}
      />
    ) : (
      <div className="grid gap-3">
        <p className="text-[0.88rem] text-ink-soft" aria-live="polite">
          {liste.total} {liste.total > 1 ? 'questions' : 'question'}
          {fileDAttente ? ', les plus anciennes d’abord' : ''}
        </p>
        <ul className="grid gap-2.5">
          {items.map((q) => (
            <li key={q.id}>
              <CarteQuestion q={q} conf={conf} active={courant?.id === q.id} maintenant={maintenant} moi={utilisateur.id} onClick={() => selectionner(q.id)} />
            </li>
          ))}
        </ul>
        <VoirPlus liste={liste} mot="question" />
      </div>
    );

  return (
    <>
      <div className="mb-5 grid gap-3">
        <p className="max-w-[66ch] text-ink-soft">
          {conf
            ? 'Questions privées : le jeune lit la réponse avec son code de suivi. Elles sont supprimées automatiquement après 90 jours.'
            : 'Questions posées sur le site. Réponds pour les publier avec ta réponse, publie-les telles quelles, ou choisis de ne pas les publier.'}
        </p>
        <Filtres label="Filtrer les questions" options={FILTRES[type]} valeur={statut} onChange={setStatut} />
      </div>
      <VueDivisee
        liste={contenuListe}
        detail={
          courant && (
            <DetailQuestion
              key={`${courant.id}-${courant.statut}`}
              q={courant}
              type={typeStatut}
              maintenant={maintenant}
              iaDisponible={iaDisponible}
              setIaDisponible={(v) => setIaCoupee(!v)}
              brouillons={brouillons}
              destinataires={destinataires}
              onDifferee={differee}
              onRepondre={repondre}
              onAttribuer={attribuer}
              suivante={suivante}
            />
          )
        }
        onFermer={() => selectionner(null)}
        vide={items?.length ? <div className="hidden rounded-(--radius-card) border border-dashed border-line p-10 text-center text-ink-soft lg:block">Choisis une question pour la lire et y répondre.</div> : null}
      />
    </>
  );
}

// Onglets Publiques / Confidentielles (seulement ceux autorisés), avec le nombre en attente.
function Onglets({ types, actif }) {
  const { aFaire } = useCompteurs();
  const infos = {
    publiques: { libelle: 'Publiques', icone: MessageCircle, n: aFaire.questionsPubliquesAModerer },
    confidentielles: { libelle: 'Confidentielles', icone: Lock, n: aFaire.questionsConfidentiellesSansReponse },
  };
  if (types.length < 2) return null;
  return (
    <nav aria-label="Type de questions" className="mb-5 inline-flex rounded-full border border-line bg-surface p-1">
      {types.map((t) => {
        const i = infos[t];
        return (
          <Link
            key={t}
            to={`${BASE}/questions/${t}`}
            aria-current={actif === t ? 'page' : undefined}
            className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-[0.95rem] font-semibold transition-colors ${actif === t ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}
          >
            <i.icone size={16} aria-hidden="true" />
            {i.libelle}
            {i.n ? <span className="rounded-full bg-gold px-1.5 text-[0.75rem] leading-[1.2rem] font-bold text-[#161a2e]">{i.n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

// Écran des questions : choisit l'onglet autorisé, puis affiche la liste.
export default function Questions() {
  useTitre('Questions');
  const { type } = useParams();
  const { peut } = useSession();
  const { aFaire } = useCompteurs();
  const types = [peut('questions_publiques') && 'publiques', peut('questions_confidentielles') && 'confidentielles'].filter(Boolean);

  if (!type || !types.includes(type)) {
    // Par défaut : le premier onglet qui a quelque chose à traiter.
    const defaut = types.find((t) => (t === 'publiques' ? aFaire.questionsPubliquesAModerer : aFaire.questionsConfidentiellesSansReponse)) ?? types[0];
    return <Navigate to={`${BASE}/questions/${defaut}`} replace />;
  }
  return (
    <div>
      <Onglets types={types} actif={type} />
      <VueQuestions key={type} type={type} />
    </div>
  );
}
