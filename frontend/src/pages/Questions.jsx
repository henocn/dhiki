import { ArrowRight, Check, ChevronDown, Send, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Chargement, EtatErreur, EtatVide, Modale } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { exigerCompte, useCompte } from '../lib/compte.js';
import { themeDe } from '../lib/themes.js';
import { Motif } from '../components/illustrations/Tissage.jsx';
import { formaterDate } from '../lib/utils.js';

const MIN = 10;
const MAX = 2000;
const PAR_PAGE = 10;

// Message d'erreur lisible et bienveillant pour une erreur d'API.
function messageErreur(error) {
  if (!error) return null;
  if (error.status === 429) return 'Tu as déjà envoyé plusieurs questions dans l’heure. Pour que chacun·e reçoive une réponse, on limite les envois. Réessaie un peu plus tard.';
  if (error.status === 401) return 'Ta session a expiré. Reconnecte-toi, puis renvoie ta question.';
  if (error.code === 'NETWORK_ERROR') return 'La connexion semble coupée. Vérifie ta connexion, puis réessaie : rien n’est perdu.';
  if (error.status === 400 && error.details?.length) return error.details.map((d) => d.message).join(' ');
  return 'Quelque chose n’a pas marché de notre côté. Réessaie dans un instant.';
}

// Page « Questions » : poser une question à un·e pro, lire les réponses publiques.
export default function Questions() {
  const [params, setParams] = useSearchParams();
  const demande = params.get('type');
  const [type, setType] = useState(demande === 'publique' ? demande : null);
  const [envoyee, setEnvoyee] = useState(null);
  const { statut } = useCompte();

  // Ouvre la question privée (compte nécessaire : la réponse arrive dans Mon espace).
  const ecrirePrive = useCallback(() => exigerCompte('Pour poser une question privée et lire la réponse dans Mon espace.', () => setType('confidentielle')), []);

  // Ouvre directement le bon formulaire quand l'adresse le demande (?type=confidentielle).
  useEffect(() => {
    if (demande === 'publique') setType('publique');
    if (demande === 'confidentielle' && statut !== 'chargement') ecrirePrive();
  }, [demande, statut, ecrirePrive]);

  // Ferme le formulaire et nettoie l'adresse.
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
            faits={['Le ou la pro ne voit pas ton nom', 'Réponse dans Mon espace', 'Effacée après 90 jours']}
            action="Écrire en privé"
            onClick={ecrirePrive}
            apercu={
              <div className="grid gap-2 rounded-2xl bg-white/60 px-4 py-4">
                <span className="text-[0.85rem] font-semibold opacity-70">Réponse d’un·e psychologue · exemple</span>
                <p className="font-quote text-[1.3rem] leading-snug">« Ce que tu décris, beaucoup de jeunes le vivent. On peut en parler… »</p>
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

      <Publiques onPoser={() => setType('publique')} />

      <Modale ouvert={Boolean(type)} onFermer={fermer} titre={type === 'publique' ? 'Ta question, en public' : 'Ta question, en privé'} largeur="max-w-[620px]">
        {type && <Formulaire key={type} type={type} onEnvoye={surEnvoi} onFermer={fermer} />}
      </Modale>
    </div>
  );
}

// Repères chiffrés, vrais et vérifiables (délai habituel, durée de conservation).
const CHIFFRES = [
  { valeur: '0', libelle: 'nom montré au ou à la pro' },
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

// Formulaire d'une question : un champ, un compteur, un bouton.
function Formulaire({ type, onEnvoye, onFermer }) {
  const [saisie, setSaisie] = useState({ contenu: '', pseudo: '' });
  const [etat, setEtat] = useState({ envoi: false, erreur: null });
  const longueur = saisie.contenu.trim().length;
  const publique = type === 'publique';

  // Envoie la question.
  async function envoyer(event) {
    event.preventDefault();
    if (etat.envoi || longueur < MIN) return;
    setEtat({ envoi: true, erreur: null });
    try {
      const contenu = saisie.contenu.trim();
      const body = publique ? { contenu, pseudo: saisie.pseudo.trim() || undefined } : { contenu };
      const data = await api(publique ? '/questions/publiques' : '/compte/questions', { method: 'POST', body });
      onEnvoye({ type, extrait: contenu, ...data });
    } catch (error) {
      setEtat({ envoi: false, erreur: error });
    }
  }

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-5">
      <p className="-mt-2 text-[0.98rem] text-ink-soft">
        {publique
          ? 'Un·e professionnel·le la relit et y répond en général sous 48 h.'
          : 'Seul·e un·e professionnel·le la lira. La réponse arrive dans Mon espace, en général sous 48 h.'}
      </p>

      {publique && (
        <label className="champ">
          <span>
            Pseudo
          </span>
          <input type="text" className="saisie" value={saisie.pseudo} maxLength={40} onChange={(e) => setSaisie((b) => ({ ...b, pseudo: e.target.value }))} placeholder="Jean" autoComplete="off" />
        </label>
      )}

      <label className="champ">
        <span>Ta question</span>
        <textarea
          autoFocus
          rows={4}
          className="saisie min-h-[110px] resize-y text-[1.05rem] leading-relaxed"
          value={saisie.contenu}
          maxLength={MAX}
          onChange={(e) => setSaisie((b) => ({ ...b, contenu: e.target.value }))}
          placeholder="Écris-la comme elle te vient, avec tes mots…"
          aria-describedby="question-compteur"
        />
        <span id="question-compteur" className="flex justify-between gap-4 text-[0.9rem] font-normal text-ink-soft">
          <span>{longueur > 0 && longueur < MIN ? `Encore ${MIN - longueur} caractère${MIN - longueur > 1 ? 's' : ''} au minimum.` : ''}</span>
          <span className="tabular-nums">
            {saisie.contenu.length} / {MAX}
          </span>
        </span>
      </label>

      {etat.erreur && (
        <p role="alert" className="rounded-2xl bg-surface-2 p-4 font-medium">
          {messageErreur(etat.erreur)}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <button type="button" className="btn btn-discret" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn btn-indigo" disabled={etat.envoi || longueur < MIN}>
          <Send size={17} aria-hidden="true" />
          {etat.envoi ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    </form>
  );
}

// Confirmation d'envoi, dans la page (elle ne disparaît pas par un clic malheureux).
function Confirmation({ resultat, onFermer }) {
  const titre = useRef(null);
  const publique = resultat.type === 'publique';

  useEffect(() => {
    titre.current?.focus({ preventScroll: true });
    titre.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  return (
    <section className="grid animate-lever gap-4 rounded-(--radius-panel) bg-palm-tint p-7 sm:p-10" aria-labelledby="envoi-titre">
      <h2 ref={titre} id="envoi-titre" tabIndex={-1} className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-bold outline-none">
        Merci, ta question est bien arrivée.
      </h2>
      <p className="max-w-[60ch] text-[1.1rem]">
        {publique
          ? 'Elle sera publiée après relecture par l’équipe, avec la réponse d’un·e professionnel·le, en général sous 48 h. Reviens la lire plus bas sur cette page.'
          : 'Un·e professionnel·le te répond en général sous 48 h. La réponse arrivera dans Mon espace.'}
      </p>
      <div className="flex flex-wrap gap-3">
        {!publique && (
          <Link to="/mon-espace#questions" className="btn btn-indigo">
            Voir Mon espace
          </Link>
        )}
        <button type="button" className={publique ? 'btn btn-indigo' : 'btn btn-discret'} onClick={onFermer}>
          <Check size={18} aria-hidden="true" />
          C’est noté
        </button>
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
