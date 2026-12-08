import { ArrowRight, Check, ChevronDown, Clock, Copy, LifeBuoy, Search, Send, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { codesLocaux, garderCode, oublierCode, restaurerCode } from '../components/parcours/codesQuestions.js';
import { useToasts } from '../components/Toasts.jsx';
import { Chargement, EtatErreur, EtatVide, Modale } from '../components/ui.jsx';
import { useUrgence } from '../components/urgence/UrgenceContext.jsx';
import { api } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
import { Motif } from '../components/illustrations/Tissage.jsx';
import { formaterDate } from '../lib/utils.js';

const MIN = 10;
const MAX = 2000;
const PAR_PAGE = 10;
const TYPES = ['confidentielle', 'publique'];

// Message d'erreur lisible et bienveillant pour une erreur d'API.
function messageErreur(error, contexte = 'envoi') {
  if (!error) return null;
  if (error.status === 429) {
    return contexte === 'envoi'
      ? 'Tu as déjà envoyé plusieurs questions dans l’heure. Pour que chacun·e reçoive une réponse, on limite les envois. Ton brouillon est gardé : réessaie un peu plus tard.'
      : 'Beaucoup de tentatives en peu de temps. Attends quelques minutes, puis réessaie.';
  }
  if (error.status === 404 && contexte === 'suivi') return 'Aucune question ne correspond à ce code, ou elle a expiré. Vérifie les lettres, sans espace en trop.';
  if (error.code === 'NETWORK_ERROR') return 'La connexion semble coupée. Vérifie ta connexion, puis réessaie : rien n’est perdu.';
  if (error.status === 400 && error.details?.length) return error.details.map((d) => d.message).join(' ');
  return 'Quelque chose n’a pas marché de notre côté. Réessaie dans un instant.';
}

// Met un code au format lisible (lettres majuscules, groupes de 4).
function formaterCode(brut) {
  const propre = brut.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  return propre.match(/.{1,4}/g)?.join('-') ?? '';
}

// Page « Questions » : poser une question à un·e pro, suivre sa réponse, lire les réponses publiques.
export default function Questions() {
  const [params, setParams] = useSearchParams();
  const demande = params.get('type');
  const [type, setType] = useState(TYPES.includes(demande) ? demande : null);
  const [envoyee, setEnvoyee] = useState(null);

  // Ouvre directement le bon formulaire quand l'adresse le demande (?type=confidentielle).
  useEffect(() => {
    if (TYPES.includes(demande)) setType(demande);
  }, [demande]);

  // Ferme le formulaire (le brouillon reste gardé) et nettoie l'adresse.
  const fermer = useCallback(() => {
    setType(null);
    if (params.get('type')) setParams({}, { replace: true });
  }, [params, setParams]);

  // Question envoyée : on ferme la fenêtre et on affiche la confirmation dans la page.
  function surEnvoi(resultat) {
    setType(null);
    setEnvoyee(resultat);
    if (params.get('type')) setParams({}, { replace: true });
  }

  return (
    <div className="pb-28 lg:pb-8">
      <section className="conteneur grid gap-12 pt-10 pb-20 sm:pt-16 sm:pb-24" aria-labelledby="questions-titre">
        <div className="grid gap-8">
          <h1 id="questions-titre" className="max-w-[17ch] text-[clamp(2.5rem,6vw,4.4rem)] leading-[1.04] font-bold">
            Pose ta question à un·e pro, sans dire qui tu es.
          </h1>
          <div className="grid gap-8 lg:grid-cols-[1fr_1.25fr] lg:items-end lg:gap-16">
            <p className="max-w-[46ch] text-[1.15rem] leading-relaxed text-ink-soft">
              Des psychologues et des professionnel·les formé·es te répondent, gratuitement. Aucune question n’est bête : celle qui te trotte dans la tête, d’autres se la posent aussi.
            </p>
            <dl className="grid grid-cols-3 gap-4 border-t border-line pt-5">
              {CHIFFRES.map((c) => (
                <div key={c.valeur} className="grid content-start gap-1">
                  <dt className="order-2 text-[0.95rem] leading-snug text-ink-soft">{c.libelle}</dt>
                  <dd className="order-1 font-display text-[clamp(2.2rem,5vw,3.4rem)] leading-none font-bold">{c.valeur}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {envoyee && <Confirmation resultat={envoyee} onFermer={() => setEnvoyee(null)} />}

        <div className="grid gap-4 md:grid-cols-[1.12fr_1fr]">
          <Choix
            theme="deuil"
            titre="En privé"
            phrase="Seul·e toi et le ou la pro qui te répond la lisez."
            faits={['Pas de pseudo, pas de nom', 'Un code secret ouvre la réponse', 'Effacée après 90 jours']}
            action="Écrire en privé"
            onClick={() => setType('confidentielle')}
            apercu={
              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-current/30 px-4 py-3">
                  <span className="text-[0.85rem] font-semibold opacity-70">Ton code</span>
                  <code className="font-display text-[1.15rem] font-bold tracking-[0.08em]">K7PM-····-····-····</code>
                </div>
                <p className="rounded-2xl rounded-tl-md bg-white/60 px-4 py-3 font-quote text-[1.3rem] leading-snug">« Ce que tu décris, beaucoup de jeunes le vivent. On peut en parler… »</p>
              </div>
            }
          />
          <Choix
            theme="concentration"
            titre="En public"
            phrase="Visible par tout le monde après relecture, avec la réponse."
            faits={['Pseudo facultatif', 'Relue avant publication', 'Aide d’autres jeunes']}
            action="Poser publiquement"
            onClick={() => setType('publique')}
            apercu={
              <div className="grid gap-2 rounded-2xl bg-white/60 px-4 py-4">
                <span className="text-[0.85rem] font-semibold opacity-70">Étoile du matin, 17 ans · exemple</span>
                <p className="font-quote text-[1.4rem] leading-snug">« Comment arrêter de me comparer aux autres sur les réseaux ? »</p>
              </div>
            }
          />
        </div>
      </section>

      <Suivi />
      <Publiques onPoser={() => setType('publique')} />

      <Modale ouvert={Boolean(type)} onFermer={fermer} titre={type === 'publique' ? 'Ta question, en public' : 'Ta question, en privé'} largeur="max-w-[620px]">
        {type && <Formulaire key={type} type={type} onEnvoye={surEnvoi} onFermer={fermer} />}
      </Modale>
    </div>
  );
}

// Repères chiffrés, vrais et vérifiables (délai habituel, durée de conservation).
const CHIFFRES = [
  { valeur: '0', libelle: 'nom, e-mail ou numéro demandé' },
  { valeur: '48 h', libelle: 'pour une réponse, en général' },
  { valeur: '90 j', libelle: 'puis ta question privée s’efface' },
];

// Une façon de poser sa question : champ de couleur du thème, aperçu concret, un seul bouton.
function Choix({ theme, titre, phrase, faits, apercu, action, onClick }) {
  const t = themeDe(theme);
  return (
    <article className="flex flex-col gap-6 rounded-(--radius-panel) p-7 sm:p-9" style={{ background: t.teinte, color: t.encre }}>
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-2">
          <h2 className="text-[clamp(1.8rem,3.2vw,2.4rem)] font-bold" style={{ color: t.encre }}>
            {titre}
          </h2>
          <p className="max-w-[34ch] text-[1.08rem] opacity-85">{phrase}</p>
        </div>
        <svg viewBox="0 0 62 20" className="w-16 shrink-0" aria-hidden="true">
          {['damier', 'losange', 'bandesH'].map((m, i) => (
            <g key={m} transform={`translate(${i * 21} 0)`}>
              <Motif type={m} s={20} fond={i === 1 ? t.accent : t.encre} trame={i === 1 ? t.teinte : t.accent} />
            </g>
          ))}
        </svg>
      </div>
      <div aria-hidden="true">{apercu}</div>
      <p className="text-[0.98rem] font-semibold">{faits.join(' · ')}</p>
      <button type="button" className="btn mt-auto w-fit text-[1.05rem]" style={{ background: t.encre, color: t.teinte }} onClick={onClick}>
        {action}
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </article>
  );
}

// Lit un brouillon gardé pour la durée de la visite (sessionStorage, effacé par « Quitter ce site »).
function lireBrouillon(type) {
  try {
    return JSON.parse(sessionStorage.getItem(`dhiki_brouillon_question_${type}`)) ?? { contenu: '', pseudo: '' };
  } catch {
    return { contenu: '', pseudo: '' };
  }
}

// Formulaire d'une question : compteur, brouillon auto, attentes honnêtes, erreurs douces.
function Formulaire({ type, onEnvoye, onFermer }) {
  const [brouillon, setBrouillon] = useState(() => lireBrouillon(type));
  const [etat, setEtat] = useState({ envoi: false, erreur: null });
  const { ouvrirUrgence } = useUrgence();
  const longueur = brouillon.contenu.trim().length;
  const publique = type === 'publique';

  useEffect(() => {
    try {
      const cle = `dhiki_brouillon_question_${type}`;
      if (brouillon.contenu || brouillon.pseudo) sessionStorage.setItem(cle, JSON.stringify(brouillon));
      else sessionStorage.removeItem(cle);
    } catch {
      /* stockage indisponible : pas de brouillon */
    }
  }, [brouillon, type]);

  // Envoie la question ; vide le brouillon en cas de succès.
  async function envoyer(event) {
    event.preventDefault();
    if (etat.envoi || longueur < MIN) return;
    setEtat({ envoi: true, erreur: null });
    try {
      const contenu = brouillon.contenu.trim();
      const body = publique ? { contenu, pseudo: brouillon.pseudo.trim() || undefined } : { contenu };
      const data = await api(`/questions/${publique ? 'publiques' : 'confidentielles'}`, { method: 'POST', body });
      try {
        sessionStorage.removeItem(`dhiki_brouillon_question_${type}`);
      } catch {
        /* ignoré */
      }
      onEnvoye({ type, extrait: contenu, ...data });
    } catch (error) {
      setEtat({ envoi: false, erreur: error });
    }
  }

  // Ferme la fenêtre puis ouvre l'aide immédiate (le brouillon reste gardé).
  function aideImmediate() {
    onFermer();
    ouvrirUrgence();
  }

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-5">
      <p className="-mt-2 flex items-start gap-2.5 rounded-2xl bg-gold-tint p-4 text-[0.98rem]">
        <ShieldCheck size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          {publique ? 'Elle sera lue par l’équipe avant d’être publiée. ' : 'Seul·e un·e professionnel·le la lira. '}
          N’écris pas ton nom, ton école ni ton numéro.
        </span>
      </p>

      {publique && (
        <label className="champ">
          <span>
            Pseudo <span className="font-normal text-ink-soft">(facultatif)</span>
          </span>
          <input type="text" className="saisie" value={brouillon.pseudo} maxLength={40} onChange={(e) => setBrouillon((b) => ({ ...b, pseudo: e.target.value }))} placeholder="Ex. : Étoile du matin" autoComplete="off" />
        </label>
      )}

      <label className="champ">
        <span>Ta question</span>
        <textarea
          autoFocus
          className="saisie min-h-[180px] resize-y text-[1.05rem] leading-relaxed"
          value={brouillon.contenu}
          maxLength={MAX}
          onChange={(e) => setBrouillon((b) => ({ ...b, contenu: e.target.value }))}
          placeholder="Écris-la comme elle te vient, avec tes mots…"
          aria-describedby="question-compteur"
        />
        <span id="question-compteur" className="flex justify-between gap-4 text-[0.9rem] font-normal text-ink-soft">
          <span>{longueur > 0 && longueur < MIN ? `Encore ${MIN - longueur} caractère${MIN - longueur > 1 ? 's' : ''} au minimum.` : 'Brouillon gardé le temps de ta visite.'}</span>
          <span className="tabular-nums">
            {brouillon.contenu.length} / {MAX}
          </span>
        </span>
      </label>

      <p className="text-[0.95rem] text-ink-soft">
        Un·e pro te répond en général sous 48 h.{' '}
        {!publique && 'Tu recevras un code secret à noter : sans lui, impossible de lire la réponse.'} Si tu es en danger maintenant, n’attends pas&nbsp;:{' '}
        <button type="button" className="lien inline-flex items-center gap-1" onClick={aideImmediate}>
          <LifeBuoy size={15} aria-hidden="true" />
          trouver de l’aide tout de suite
        </button>
        .
      </p>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-surface-2 p-4 font-medium">
          {messageErreur(etat.erreur)}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
        <button type="button" className="btn btn-discret" onClick={onFermer}>
          Plus tard
        </button>
        <button type="submit" className="btn btn-indigo" disabled={etat.envoi || longueur < MIN}>
          <Send size={17} aria-hidden="true" />
          {etat.envoi ? 'Envoi…' : 'Envoyer ma question'}
        </button>
      </div>
    </form>
  );
}

// Confirmation d'envoi, dans la page (elle ne disparaît pas par un clic malheureux).
function Confirmation({ resultat, onFermer }) {
  const titre = useRef(null);
  const [copie, setCopie] = useState(false);
  const codes = codesLocaux.utiliser();
  const garde = codes.some((c) => c.code === resultat.codeSuivi);
  const { notifier } = useToasts();

  useEffect(() => {
    titre.current?.focus({ preventScroll: true });
    titre.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  // Copie le code dans le presse-papiers.
  async function copier() {
    try {
      await navigator.clipboard.writeText(resultat.codeSuivi);
      setCopie(true);
      notifier('Code copié');
    } catch {
      notifier('Copie impossible : note le code à la main.', { erreur: true });
    }
  }

  // Garde le code sur cet appareil.
  function garder() {
    if (garderCode({ code: resultat.codeSuivi, extrait: resultat.extrait, expireLe: resultat.expireLe })) notifier('Code gardé sur ce téléphone');
    else notifier('Ce téléphone refuse l’enregistrement. Note le code à la main.', { erreur: true });
  }

  if (resultat.type === 'publique') {
    return (
      <section className="grid animate-lever gap-4 rounded-(--radius-panel) bg-palm-tint p-7 sm:p-10" aria-labelledby="envoi-titre">
        <h2 ref={titre} id="envoi-titre" tabIndex={-1} className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-bold outline-none">
          Merci, ta question est bien arrivée.
        </h2>
        <p className="max-w-[60ch] text-[1.1rem]">Elle sera publiée après relecture par l’équipe, avec la réponse d’un·e professionnel·le, en général sous 48 h. Reviens la lire plus bas sur cette page.</p>
        <button type="button" className="btn btn-indigo w-fit" onClick={onFermer}>
          C’est noté
        </button>
      </section>
    );
  }

  return (
    <section className="grid animate-lever gap-7 rounded-(--radius-panel) bg-surface p-7 shadow-lift ring-2 ring-gold sm:p-12" aria-labelledby="envoi-titre">
      <div className="grid gap-3">
        <h2 ref={titre} id="envoi-titre" tabIndex={-1} className="text-[clamp(1.8rem,3.6vw,2.6rem)] font-bold outline-none">
          Ta question est partie. Voici ton code secret.
        </h2>
        <p className="max-w-[62ch] text-[1.1rem] text-ink-soft">C’est le seul moyen de lire la réponse. Nous ne connaissons pas ton identité, donc nous ne pourrons pas te le renvoyer : note-le maintenant.</p>
      </div>

      <div className="flex flex-col items-start gap-4 rounded-(--radius-card) border-2 border-dashed border-gold bg-gold-tint/50 p-5 sm:flex-row sm:items-center sm:p-7">
        <code className="grow font-display text-[clamp(1.5rem,5.4vw,2.6rem)] leading-tight font-bold tracking-[0.08em] break-all select-all" aria-label={`Code : ${resultat.codeSuivi.split('').join(' ')}`}>
          {resultat.codeSuivi}
        </code>
        <button type="button" className="btn btn-contour shrink-0" onClick={copier}>
          {copie ? <Check size={18} className="text-palm" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          {copie ? 'Copié' : 'Copier'}
        </button>
      </div>

      <div className="grid gap-4 rounded-2xl bg-surface-2 p-5 sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <Smartphone size={22} className="text-ink-soft" aria-hidden="true" />
        <div className="grid gap-1">
          <p className="font-semibold">{garde ? 'Gardé sur ce téléphone.' : 'Garder ce code sur ce téléphone ?'}</p>
          <p className="text-[0.95rem] text-ink-soft">
            {garde ? 'Tu le retrouveras dans « Mes questions », plus bas, pour relire la réponse en un geste.' : 'Pratique, mais toute personne qui utilise ce téléphone pourra le voir. Fais-le seulement si le téléphone est à toi.'}
          </p>
        </div>
        {!garde && (
          <button type="button" className="btn btn-contour btn-sm" onClick={garder}>
            Garder le code
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="btn btn-indigo" onClick={onFermer}>
          <Check size={18} aria-hidden="true" />
          Je l’ai noté
        </button>
        {resultat.expireLe && <p className="text-[0.95rem] text-ink-soft">Reviens dans 48 h environ. Ta question sera effacée le {formaterDate(resultat.expireLe)}.</p>}
      </div>
    </section>
  );
}

// Carte d'une question suivie : la question, puis la réponse ou l'attente.
function CarteSuivi({ question }) {
  return (
    <div className="grid animate-fondu gap-4 rounded-(--radius-card) bg-surface p-5 ring-1 ring-line sm:p-6">
      <p className="text-[0.9rem] text-ink-soft">Envoyée le {formaterDate(question.creeLe)}</p>
      <p className="font-semibold whitespace-pre-line">{question.contenu}</p>
      {question.reponse ? (
        <div className="border-l-[3px] border-palm pl-4">
          <p className="flex items-center gap-1.5 text-[0.9rem] font-bold text-palm">
            <ShieldCheck size={16} aria-hidden="true" />
            Réponse d’un·e professionnel·le
          </p>
          <p className="mt-1.5 whitespace-pre-line">{question.reponse}</p>
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-4 py-3 text-ink-soft">
          <Clock size={17} className="shrink-0" aria-hidden="true" />
          Pas encore de réponse. Un·e pro te répond en général sous 48 h : reviens un peu plus tard.
        </p>
      )}
    </div>
  );
}

// Section de suivi : saisir un code, ou rouvrir en un geste un code gardé sur l'appareil.
function Suivi() {
  const codes = codesLocaux.utiliser();
  const [code, setCode] = useState('');
  const [etat, setEtat] = useState({ envoi: false, erreur: null, question: null, code: null });
  const { notifier } = useToasts();

  // Interroge l'API avec un code.
  async function consulter(valeur) {
    setEtat({ envoi: true, erreur: null, question: null, code: valeur });
    try {
      const question = await api('/questions/confidentielles/suivi', { method: 'POST', body: { code: valeur } });
      setEtat({ envoi: false, erreur: null, question, code: valeur });
    } catch (error) {
      setEtat({ envoi: false, erreur: error, question: null, code: valeur });
    }
  }

  // Oublie un code gardé, avec « Annuler ».
  function oublier(c) {
    oublierCode(c.code);
    notifier('Code retiré de ce téléphone', { action: { libelle: 'Annuler', faire: () => restaurerCode(c) } });
  }

  const valide = code.replace(/[^a-z0-9]/gi, '').length >= 16;
  const resultatSaisie = etat.code === code && (etat.question || etat.erreur);

  return (
    <section id="mes-questions" className="scroll-mt-24 bg-surface-2 py-20 sm:py-24" aria-labelledby="suivi-titre">
      <div className="conteneur grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="grid content-start gap-5">
          <h2 id="suivi-titre" className="titre-section">
            J’ai déjà un code.
          </h2>
          <p className="intro-section">Entre ton code de suivi pour lire la réponse à ta question privée.</p>
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (valide && !etat.envoi) consulter(code);
            }}
          >
            <label className="sr-only" htmlFor="code-suivi">
              Code de suivi
            </label>
            <input
              id="code-suivi"
              type="text"
              className="saisie font-display text-[1.15rem] font-bold tracking-[0.08em]"
              value={code}
              onChange={(e) => setCode(formaterCode(e.target.value))}
              placeholder="ABCD-EFGH-JKLM-NPQR"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
            />
            <button type="submit" className="btn btn-indigo shrink-0" disabled={!valide || etat.envoi}>
              <Search size={18} aria-hidden="true" />
              {etat.envoi && etat.code === code ? 'Recherche…' : 'Voir la réponse'}
            </button>
          </form>
          <div aria-live="polite">
            {resultatSaisie && etat.erreur && <p className="rounded-2xl bg-surface p-4 font-medium">{messageErreur(etat.erreur, 'suivi')}</p>}
            {resultatSaisie && etat.question && <CarteSuivi question={etat.question} />}
          </div>
        </div>

        <div className="grid content-start gap-5">
          <h3 className="flex items-center gap-2.5 text-[1.5rem] font-bold">
            <Smartphone size={22} aria-hidden="true" />
            Mes questions
          </h3>
          <p className="text-ink-soft">Les codes que tu as choisi de garder sur ce téléphone. Ils ne sont enregistrés nulle part ailleurs.</p>
          {codes.length === 0 ? (
            <p className="rounded-(--radius-card) border border-dashed border-line p-5 text-ink-soft">Aucun code gardé ici. Au moment d’envoyer une question privée, tu pourras choisir de garder son code sur ce téléphone.</p>
          ) : (
            <ul className="grid gap-3">
              {codes.map((c) => {
                const actif = etat.code === c.code && etat.code !== code;
                return (
                  <li key={c.code} className="grid gap-3 rounded-(--radius-card) bg-surface p-4 ring-1 ring-line sm:p-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="grid grow gap-0.5">
                        <code className="font-display font-bold tracking-[0.06em]">{c.code}</code>
                        <span className="line-clamp-1 text-[0.92rem] text-ink-soft">
                          {c.extrait || 'Question privée'} · {formaterDate(c.date)}
                        </span>
                      </span>
                      <button type="button" className="btn btn-contour btn-sm" onClick={() => consulter(c.code)} disabled={etat.envoi && etat.code === c.code}>
                        {etat.envoi && etat.code === c.code ? 'Recherche…' : 'Voir la réponse'}
                      </button>
                      <button type="button" className="btn-icone" onClick={() => oublier(c)} aria-label={`Oublier le code ${c.code} sur ce téléphone`}>
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                    <div aria-live="polite">
                      {actif && etat.erreur && <p className="rounded-xl bg-surface-2 p-3">{messageErreur(etat.erreur, 'suivi')}</p>}
                      {actif && etat.question && <CarteSuivi question={etat.question} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

// Questions publiques déjà répondues, en accordéon, avec filtre par thème quand il est connu.
function Publiques({ onPoser }) {
  const [liste, setListe] = useState([]);
  const [page, setPage] = useState(1);
  const [etat, setEtat] = useState({ chargement: true, erreur: null, fin: false });
  const [filtre, setFiltre] = useState(null);
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    const controleur = new AbortController();
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    api(`/questions/publiques?page=${page}&parPage=${PAR_PAGE}`, { signal: controleur.signal })
      .then((data) => {
        setListe((l) => (page === 1 ? data : [...l, ...data.filter((q) => !l.some((x) => x.id === q.id))]));
        setEtat({ chargement: false, erreur: null, fin: data.length < PAR_PAGE });
      })
      .catch((erreur) => {
        if (erreur.name !== 'AbortError') setEtat({ chargement: false, erreur, fin: false });
      });
    return () => controleur.abort();
  }, [page, essai]);

  const repondues = liste.filter((q) => q.statut === 'repondue' && q.reponse);
  const themes = [...new Map(repondues.filter((q) => q.rubrique?.slug).map((q) => [q.rubrique.slug, q.rubrique])).values()];
  const visibles = filtre ? repondues.filter((q) => q.rubrique?.slug === filtre) : repondues;

  return (
    <section className="conteneur py-20 sm:py-28" aria-labelledby="publiques-titre">
      <div className="mb-10 grid gap-3">
        <h2 id="publiques-titre" className="titre-section">
          Ils et elles ont demandé.
        </h2>
        <p className="intro-section">Des questions posées publiquement, et les réponses de nos professionnel·les. Peut-être que la tienne y est déjà.</p>
      </div>

      {themes.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filtrer par thème">
          <button type="button" className="puce" aria-pressed={!filtre} onClick={() => setFiltre(null)}>
            Tous les thèmes
          </button>
          {themes.map((t) => (
            <button key={t.slug} type="button" className="puce" aria-pressed={filtre === t.slug} onClick={() => setFiltre(t.slug)}>
              <span className="size-2.5 rounded-full" style={{ background: themeDe(t.slug).accent }} aria-hidden="true" />
              {t.nom}
            </button>
          ))}
        </div>
      )}

      {etat.erreur && liste.length === 0 && <EtatErreur error={etat.erreur} onRetry={() => setEssai((n) => n + 1)} />}
      {etat.chargement && liste.length === 0 && <Chargement lignes={5} className="max-w-[860px]" />}
      {!etat.chargement && !etat.erreur && repondues.length === 0 && (
        <EtatVide titre="Pas encore de réponse publiée." texte="Les premières questions publiques sont en cours de réponse. Ta question pourrait être la première à aider d’autres jeunes.">
          <button type="button" className="btn btn-indigo" onClick={onPoser}>
            Poser une question publique
          </button>
        </EtatVide>
      )}

      {visibles.length > 0 && (
        <ul className="grid max-w-[860px] gap-3">
          {visibles.map((q) => (
            <li key={q.id}>
              <details className="group carte overflow-hidden open:shadow-soft">
                <summary className="flex cursor-pointer list-none items-start gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
                  <span className="grid grow gap-1.5">
                    <span className="font-quote text-[clamp(1.35rem,2.4vw,1.6rem)] leading-snug">« {q.contenu} »</span>
                    <span className="text-[0.9rem] text-ink-soft">
                      {q.pseudo || 'Anonyme'} · {formaterDate(q.creeLe)}
                      {q.rubrique?.nom ? ` · ${q.rubrique.nom}` : ''}
                    </span>
                  </span>
                  <ChevronDown size={20} className="mt-1 shrink-0 text-ink-soft transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="border-t border-line px-5 pt-4 pb-6 sm:px-6">
                  <div className="border-l-[3px] border-palm pl-4">
                    <p className="flex items-center gap-1.5 text-[0.9rem] font-bold text-palm">
                      <ShieldCheck size={16} aria-hidden="true" />
                      Réponse d’un·e professionnel·le
                      {q.reponduLe && <span className="font-medium text-ink-soft">· {formaterDate(q.reponduLe)}</span>}
                    </p>
                    <p className="texte-long mt-2 text-[1.05rem] whitespace-pre-line">{q.reponse}</p>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {liste.length > 0 && !etat.fin && (
        <div className="mt-8">
          {etat.erreur ? (
            <EtatErreur error={etat.erreur} onRetry={() => setEssai((n) => n + 1)} />
          ) : (
            <button type="button" className="btn btn-contour" onClick={() => setPage((p) => p + 1)} disabled={etat.chargement}>
              {etat.chargement ? 'Chargement…' : 'Voir plus de questions'}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
