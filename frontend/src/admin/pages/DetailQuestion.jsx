import { AlertTriangle, ArrowRight, Ban, CheckCircle2, Clock, Eye, Info as IconeInfo, Lock, Pencil, Send, Sparkles, UserRoundCheck, XCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useToasts } from '../../components/Toasts.jsx';
import { api, messageErreur } from '../api.js';
import { PastilleStatut } from '../composants.jsx';
import { dateCourte, duree, ilYa } from '../outils.js';

const MIN = 10;
const MAX = 4000;

// Bouton « Proposer un brouillon » : l'IA remplit la zone de texte, rien n'est envoyé automatiquement.
function BoutonBrouillon({ type, question, onBrouillon, onIndisponible }) {
  const [etat, setEtat] = useState({ chargement: false, erreur: '' });

  // Demande un brouillon à l'assistant et le transmet à l'éditeur.
  async function proposer() {
    setEtat({ chargement: true, erreur: '' });
    try {
      const r = await api.post('/ia/brouillon', { type, question });
      onBrouillon(r.brouillon ?? '', Boolean(r.prioritaire));
      setEtat({ chargement: false, erreur: '' });
    } catch (erreur) {
      if (erreur.code === 'ASSISTANT_INDISPONIBLE') onIndisponible();
      const message =
        erreur.code === 'ASSISTANT_REFUS' || erreur.status === 502 || erreur.status === 429 || erreur.code === 'ASSISTANT_INDISPONIBLE' ? erreur.message : messageErreur(erreur);
      setEtat({ chargement: false, erreur: message });
    }
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-contour btn-sm" onClick={proposer} disabled={etat.chargement} aria-busy={etat.chargement}>
          <Sparkles size={16} aria-hidden="true" className="text-gold" />
          {etat.chargement ? 'L’assistant écrit…' : 'Proposer un brouillon'}
        </button>
        {type === 'confidentielle' && (
          <span className="flex items-center gap-1.5 text-[0.82rem] text-ink-soft">
            <IconeInfo size={14} aria-hidden="true" />
            Le texte de la question est envoyé à l’assistant IA (Anthropic), sans nom ni coordonnées.
          </span>
        )}
      </div>
      {etat.erreur && (
        <p className="text-[0.88rem] font-medium text-clay" role="alert">
          {etat.erreur}
        </p>
      )}
    </div>
  );
}

/*
 * Éditeur de réponse : zone de texte, compteur, brouillon IA facultatif.
 * Le texte en cours est gardé en mémoire (pas sur l'appareil) quand on passe d'une question à l'autre.
 */
function EditeurReponse({ q, type, iaDisponible, setIaDisponible, brouillons, libelle, onEnvoyer, onAnnuler, onPrioritaire, initial = '' }) {
  const { notifier } = useToasts();
  const id = useId();
  const zone = useRef(null);
  const memo = brouillons.current.get(q.id);
  const [texte, setTexte] = useState(memo?.texte ?? initial);
  const [ia, setIa] = useState(memo?.ia ?? false);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  // Retient le texte saisi pour cette question.
  useEffect(() => {
    if (texte !== initial) brouillons.current.set(q.id, { ...(brouillons.current.get(q.id) ?? {}), texte, ia });
    else brouillons.current.delete(q.id);
  }, [texte, ia, q.id, brouillons, initial]);

  // Insère le brouillon IA (avec « Annuler » pour retrouver le texte précédent).
  function inserer(brouillon, prioritaire) {
    const avant = texte;
    setTexte(brouillon);
    setIa(true);
    brouillons.current.set(q.id, { texte: brouillon, ia: true, prioritaire });
    onPrioritaire(prioritaire);
    zone.current?.focus();
    if (avant.trim()) notifier('Brouillon inséré', { action: { libelle: 'Annuler', faire: () => {
            setTexte(avant);
            setIa(false);
          },
        },
      });
  }

  // Envoie la réponse ; garde le texte si l'envoi échoue.
  async function envoyer(event) {
    event.preventDefault();
    const propre = texte.trim();
    if (propre.length < MIN) return setErreur(`La réponse doit contenir au moins ${MIN} caractères.`);
    setErreur('');
    setEnvoi(true);
    try {
      await onEnvoyer(propre);
      brouillons.current.delete(q.id);
    } catch (e) {
      setErreur(messageErreur(e));
      setEnvoi(false);
    }
  }

  const longueur = texte.trim().length;
  return (
    <form onSubmit={envoyer} className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label htmlFor={id} className="font-semibold">
          {libelle.titre}
        </label>
        {iaDisponible && <BoutonBrouillon type={type} question={q.contenu} onBrouillon={inserer} onIndisponible={() => setIaDisponible(false)} />}
      </div>
      <textarea
        id={id}
        ref={zone}
        className="saisie min-h-[190px] resize-y leading-relaxed"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        maxLength={MAX}
        placeholder={type === 'confidentielle' ? 'Écris ta réponse avec douceur. Le jeune la lira avec son code de suivi.' : 'Écris une réponse claire et bienveillante. Elle sera visible par tout le monde.'}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) envoyer(e);
        }}
        aria-describedby={`${id}-aide`}
        aria-invalid={erreur ? true : undefined}
      />
      <div id={`${id}-aide`} className="flex flex-wrap items-center justify-between gap-2 text-[0.84rem]">
        {ia ? (
          <span className="flex items-center gap-1.5 font-medium text-ink-soft">
            <Sparkles size={14} aria-hidden="true" className="text-gold" />
            Brouillon généré par IA. Relis et adapte avant d’envoyer.
          </span>
        ) : (
          <span className="text-ink-faint">Astuce : Ctrl + Entrée pour envoyer.</span>
        )}
        <span className={longueur > 0 && longueur < MIN ? 'text-clay' : 'text-ink-faint'}>
          {longueur} / {MAX}
        </span>
      </div>
      {erreur && (
        <p role="alert" className="text-[0.92rem] font-medium text-clay">
          {erreur}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-indigo" disabled={envoi || longueur < MIN}>
          <Send size={18} aria-hidden="true" />
          {envoi ? 'Envoi…' : libelle.bouton}
        </button>
        {onAnnuler && (
          <button type="button" className="btn btn-discret" onClick={onAnnuler}>
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}

// Libellés de l'éditeur selon le type et le statut.
function libellesEditeur(type, statut) {
  if (type === 'confidentielle') return statut === 'repondue' ? { titre: 'Modifier la réponse', bouton: 'Remplacer la réponse' } : { titre: 'Ta réponse', bouton: 'Envoyer la réponse' };
  if (statut === 'repondue') return { titre: 'Corriger la réponse', bouton: 'Enregistrer la correction' };
  if (statut === 'publiee') return { titre: 'Ta réponse', bouton: 'Publier la réponse' };
  return { titre: 'Ta réponse', bouton: 'Publier avec cette réponse' };
}

// Liste déroulante « Attribuer à… » (questions confidentielles).
function Attribution({ q, destinataires, onAttribuer }) {
  const id = useId();
  const [enCours, setEnCours] = useState(false);
  // Change le ou la destinataire.
  async function changer(event) {
    const valeur = event.target.value === '' ? null : Number(event.target.value);
    setEnCours(true);
    try {
      await onAttribuer(q, valeur);
    } finally {
      setEnCours(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={id} className="flex items-center gap-1.5 text-[0.92rem] font-semibold">
        <UserRoundCheck size={17} aria-hidden="true" />
        Attribuée à
      </label>
      <select id={id} className="saisie w-auto min-w-[200px] py-2" value={q.attribueeAId ?? ''} onChange={changer} disabled={enCours}>
        <option value="">Personne</option>
        {destinataires.map((d) => (
          <option key={d.id} value={d.id}>
            {d.libelle}
          </option>
        ))}
        {q.attribueeAId && !destinataires.some((d) => d.id === q.attribueeAId) && <option value={q.attribueeAId}>{q.attribueeA}</option>}
      </select>
    </div>
  );
}

/*
 * Détail d'une question : texte, réponse existante, éditeur de réponse et actions
 * (exactement celles que l'API permet depuis le statut courant).
 */
export default function DetailQuestion({ q, type, maintenant, iaDisponible, setIaDisponible, brouillons, destinataires, onDifferee, onRepondre, onAttribuer, suivante }) {
  const conf = type === 'confidentielle';
  const repondable = conf ? ['en_attente', 'attribuee', 'repondue'].includes(q.statut) : ['en_attente', 'publiee', 'rejetee', 'repondue'].includes(q.statut);
  const [edition, setEdition] = useState(repondable && q.statut !== 'repondue');
  const [prioritaire, setPrioritaire] = useState(brouillons.current.get(q.id)?.prioritaire ?? false);

  const actions = [];
  if (!conf) {
    if (['en_attente', 'rejetee'].includes(q.statut)) actions.push({ action: 'publier', libelle: 'Publier sans réponse', icone: Eye });
    if (q.statut === 'en_attente') actions.push({ action: 'rejeter', libelle: 'Ne pas publier', icone: Ban });
    if (['publiee', 'repondue'].includes(q.statut)) actions.push({ action: 'rejeter', libelle: 'Retirer du site', icone: XCircle });
  } else if (['en_attente', 'attribuee', 'repondue'].includes(q.statut)) {
    actions.push({ action: 'clore', libelle: q.statut === 'repondue' ? 'Clore la question' : 'Clore sans répondre', icone: CheckCircle2 });
  }

  return (
    <article className="carte grid gap-6 p-5 sm:p-7" aria-labelledby={`question-${q.id}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PastilleStatut type={type} statut={q.statut} />
          <span className="flex items-center gap-1.5 text-[0.92rem] font-medium text-ink-soft">
            <Clock size={15} aria-hidden="true" />
            Reçue {ilYa(q.creeLe, maintenant)}
          </span>
        </div>
        {suivante && (
          <button type="button" className="btn btn-discret btn-sm" onClick={suivante}>
            Suivante
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </header>

      {prioritaire && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-clay px-4 py-3 text-on-clay">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="font-semibold">Cette question semble urgente. Traite-la en priorité et pense aux contacts d’urgence si besoin.</p>
        </div>
      )}

      <section>
        <h2 id={`question-${q.id}`} className="sr-only">
          Question
        </h2>
        <p className="text-[1.15rem] leading-relaxed whitespace-pre-line">{q.contenu}</p>
        {!conf && <p className="mt-2 text-[0.92rem] text-ink-soft">Signé : {q.pseudo || 'Anonyme'}</p>}
      </section>

      {conf && (
        <div className="grid gap-3 rounded-(--radius-card) bg-surface-2 p-4 text-[0.92rem]">
          <p className="flex items-start gap-2 text-ink-soft">
            <Lock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            Question privée : seule l’équipe autorisée la voit. Le jeune lit la réponse avec son code de suivi. Supprimée automatiquement le {dateCourte(q.expireLe)}.
          </p>
          {q.heuresAttente != null && q.statut !== 'repondue' && q.statut !== 'close' && (
            <p className={`font-semibold ${q.heuresAttente >= 48 ? 'text-clay' : 'text-ink'}`}>En attente depuis {duree(q.heuresAttente)}</p>
          )}
          {['en_attente', 'attribuee'].includes(q.statut) && <Attribution q={q} destinataires={destinataires} onAttribuer={onAttribuer} />}
        </div>
      )}

      {q.reponse && !edition && (
        <section className="grid gap-2 rounded-(--radius-card) border-l-4 border-palm bg-palm-tint/60 p-4">
          <p className="text-[0.86rem] font-semibold text-palm">
            Réponse{q.reponduPar ? ` de ${q.reponduPar}` : ''}
            {q.reponduLe ? `, ${ilYa(q.reponduLe, maintenant)}` : ''}
          </p>
          <p className="leading-relaxed whitespace-pre-line">{q.reponse}</p>
          {repondable && (
            <button type="button" className="btn btn-contour btn-sm mt-1 w-fit" onClick={() => setEdition(true)}>
              <Pencil size={16} aria-hidden="true" />
              Modifier la réponse
            </button>
          )}
        </section>
      )}

      {repondable && edition && (
        <EditeurReponse
          q={q}
          type={type}
          iaDisponible={iaDisponible}
          setIaDisponible={setIaDisponible}
          brouillons={brouillons}
          libelle={libellesEditeur(type, q.statut)}
          initial={q.statut === 'repondue' ? (q.reponse ?? '') : ''}
          onEnvoyer={async (texte) => {
            await onRepondre(q, texte);
            setEdition(false);
          }}
          onPrioritaire={setPrioritaire}
          onAnnuler={q.statut === 'repondue' ? () => setEdition(false) : null}
        />
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-5">
          {actions.map((a) => (
            <button key={a.action} type="button" className="btn btn-contour btn-sm" onClick={() => onDifferee(q, a.action)}>
              <a.icone size={16} aria-hidden="true" />
              {a.libelle}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
