import { CircleAlert, PenLine, Send } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api.js';

const VIDE = { citation: '', prenom: '', age: '', ville: '', consentement: false };
const MIN = 20;
const MAX = 1200;

// Ce qui arrive après l'envoi : dit clairement, avant même d'écrire.
const SUITE = [
  'Tu envoies ton texte, sans compte ni e-mail.',
  'L’équipe le relit et retire tout détail qui pourrait te faire reconnaître.',
  'Il est publié dans ce thème, signé seulement de ce que tu as choisi.',
];

// Message lisible pour une erreur d'envoi.
function messageErreur(erreur) {
  if (erreur.code === 'NETWORK_ERROR') return 'La connexion semble coupée. Ton texte est toujours là : réessaie dans un instant.';
  if (erreur.status === 429) return 'Tu as déjà envoyé plusieurs témoignages. Réessaie un peu plus tard.';
  return erreur.details?.[0]?.message ?? 'L’envoi n’a pas abouti. Ton texte est toujours là : réessaie dans un instant.';
}

/*
 * Formulaire de témoignage d'une rubrique, replié par défaut.
 * Tout est facultatif sauf le texte et l'accord de publication ; la relecture par l'équipe est annoncée avant l'envoi.
 */
export default function TemoignageForm({ rubriqueSlug, rubriqueNom }) {
  const [ouvert, setOuvert] = useState(false);
  const [valeurs, setValeurs] = useState(VIDE);
  const [etat, setEtat] = useState({ envoi: false, erreur: null, envoye: false });
  const zoneTexte = useRef(null);
  const id = useId();
  const longueur = valeurs.citation.trim().length;
  const pret = longueur >= MIN && valeurs.consentement && !etat.envoi;

  // Met à jour un champ du formulaire.
  const maj = (champ) => (event) => {
    const valeur = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValeurs((v) => ({ ...v, [champ]: valeur }));
  };

  // Déplie le formulaire et place le curseur dans le texte.
  function ouvrir() {
    setOuvert(true);
    setTimeout(() => zoneTexte.current?.focus(), 30);
  }

  // Envoie le témoignage à l'API.
  async function envoyer(event) {
    event.preventDefault();
    if (!pret) return;
    setEtat({ envoi: true, erreur: null, envoye: false });
    try {
      await api('/temoignages', {
        method: 'POST',
        body: {
          rubrique: rubriqueSlug,
          citation: valeurs.citation.trim(),
          prenom: valeurs.prenom.trim() || undefined,
          age: valeurs.age ? Number(valeurs.age) : undefined,
          ville: valeurs.ville.trim() || undefined,
          consentement: true,
        },
      });
      setValeurs(VIDE);
      setEtat({ envoi: false, erreur: null, envoye: true });
    } catch (erreur) {
      setEtat({ envoi: false, erreur, envoye: false });
    }
  }

  if (etat.envoye) {
    return (
      <div className="grid justify-items-start gap-3 rounded-(--radius-panel) bg-palm-tint p-7 sm:p-10" role="status">
        <p className="font-display text-[1.7rem] leading-tight font-semibold">Merci. Ton témoignage est bien arrivé.</p>
        <p className="max-w-[52ch] text-ink-soft">
          L’équipe va le relire avant de le publier dans « {rubriqueNom} ». Cela prend en général quelques jours. Si un détail pouvait te faire reconnaître, il sera retiré.
        </p>
        <p className="max-w-[52ch] text-ink-soft">Ce que tu as partagé peut aider quelqu’un qui se sent seul·e aujourd’hui.</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <button type="button" className="btn btn-indigo" onClick={() => setEtat({ envoi: false, erreur: null, envoye: false })}>
            Écrire un autre témoignage
          </button>
          <Link to="/questions" className="lien inline-flex min-h-12 items-center">
            Poser une question à un·e pro
          </Link>
        </div>
      </div>
    );
  }

  if (!ouvert) {
    return (
      <div className="flex flex-col items-start gap-5 rounded-[6px] border-2 border-dashed border-line p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
        <div>
          <p className="font-display text-[1.45rem] font-semibold">Toi aussi, tu es passé·e par là&nbsp;?</p>
          <p className="mt-1 max-w-[52ch] text-ink-soft">Il reste une place sur le mur. Tes mots peuvent aider quelqu’un : anonyme, relu par l’équipe avant publication, 5 minutes environ.</p>
        </div>
        <button type="button" className="btn btn-indigo shrink-0" onClick={ouvrir} aria-expanded="false" aria-controls={`${id}-form`}>
          <PenLine size={18} aria-hidden="true" />
          Partager mon expérience
        </button>
      </div>
    );
  }

  return (
    <form id={`${id}-form`} onSubmit={envoyer} noValidate className="carte grid gap-6 p-6 sm:p-9 lg:grid-cols-[1fr_300px] lg:gap-12">
      <div className="grid gap-5">
        <div>
          <h3 className="text-[1.6rem] font-semibold">Ton témoignage</h3>
          <p className="mt-1 text-ink-soft">Raconte ce que tu as vécu et, si tu veux, ce qui t’a aidé. Pas besoin d’être bien écrit.</p>
        </div>

        <label className="champ">
          <span>Ce que tu as vécu</span>
          <textarea
            ref={zoneTexte}
            className="saisie min-h-[170px] resize-y leading-relaxed"
            value={valeurs.citation}
            onChange={maj('citation')}
            maxLength={MAX}
            rows={6}
            required
            aria-describedby={`${id}-compteur`}
            placeholder="Au début, je pensais que… Ce qui m’a aidé, c’est…"
          />
          <span id={`${id}-compteur`} className="flex justify-between text-[0.88rem] font-normal text-ink-soft">
            <span>{longueur < MIN ? `Encore ${MIN - longueur} caractère${MIN - longueur > 1 ? 's' : ''} au minimum` : 'C’est bon pour la longueur'}</span>
            <span>
              {valeurs.citation.length} / {MAX}
            </span>
          </span>
        </label>

        <fieldset className="grid gap-4">
          <legend className="mb-3 text-[0.92rem] font-semibold">
            Comment signer&nbsp;? <span className="font-normal text-ink-soft">Tout est facultatif.</span>
          </legend>
          <div className="grid gap-4 sm:grid-cols-[1fr_110px_1fr]">
            <label className="champ">
              <span>Prénom ou pseudo</span>
              <input className="saisie" value={valeurs.prenom} onChange={maj('prenom')} maxLength={40} autoComplete="off" placeholder="Ex. : Ama" />
            </label>
            <label className="champ">
              <span>Âge</span>
              <input className="saisie" type="number" inputMode="numeric" min={12} max={99} value={valeurs.age} onChange={maj('age')} />
            </label>
            <label className="champ">
              <span>Ville</span>
              <input className="saisie" value={valeurs.ville} onChange={maj('ville')} maxLength={40} autoComplete="off" placeholder="Ex. : Kara" />
            </label>
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface-2 p-4">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--indigo)]" checked={valeurs.consentement} onChange={maj('consentement')} />
          <span>
            J’accepte que mon témoignage soit publié de façon anonyme sur Dhiki, après relecture.{' '}
            <Link to="/confidentialite#temoignages" className="lien">
              Ce que deviennent ces informations
            </Link>
          </span>
        </label>

        {etat.erreur && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-clay-tint p-4 text-ink">
            <CircleAlert size={19} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
            {messageErreur(etat.erreur)}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-indigo" disabled={!pret}>
            <Send size={18} aria-hidden="true" />
            {etat.envoi ? 'Envoi…' : 'Envoyer mon témoignage'}
          </button>
          <button type="button" className="lien min-h-12 px-2" onClick={() => setOuvert(false)}>
            Plus tard
          </button>
        </div>
      </div>

      <aside className="h-fit lg:border-l lg:border-line lg:pl-10" aria-label="Ce qui se passe ensuite">
        <p className="font-display text-[1.15rem] font-semibold">Ce qui se passe ensuite</p>
        <ol className="mt-4 grid gap-4">
          {SUITE.map((texte, i) => (
            <li key={texte} className="grid grid-cols-[2rem_1fr] items-baseline text-[0.95rem]">
              <span className="font-quote text-[2.2rem] leading-none text-indigo" aria-hidden="true">
                {i + 1}
              </span>
              <span>{texte}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-[0.9rem] text-ink-soft">N’écris pas de nom de famille, d’école ni de numéro : cela protège aussi les autres.</p>
      </aside>
    </form>
  );
}
