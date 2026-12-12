import { ArrowUp, Compass, HeartHandshake, LifeBuoy, MessagesSquare, Phone, RotateCcw, Wind, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../../lib/api.js';
import { SECOURS } from '../../content/aide.js';
import { useUrgence } from '../urgence/UrgenceContext.jsx';
import { DhikiEnPied, DhikiTete } from './Mascotte.jsx';
import { RESPIRER_CALME } from '../../lib/outils.js';

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const MAX_HISTORIQUE = 28; // + le nouveau message = 29 (le serveur en accepte 30)

const SUGGESTIONS = [
  'Je stresse beaucoup pour mes examens',
  'Je n’arrive pas à dormir',
  'Je me sens seul·e en ce moment',
  'Comment aider un ami qui va mal ?',
];

// Orientation proposée quand l'IA n'est pas disponible (mode guidé, sans saisie libre).
const PISTES = [
  { to: '/faire-le-point', libelle: 'Faire le point sur ce que je ressens', detail: '2 minutes, quelques questions', icone: Compass },
  { to: RESPIRER_CALME, libelle: 'Me calmer tout de suite', detail: 'Une respiration guidée', icone: Wind },
  { to: '/questions', libelle: 'Poser ma question à un·e pro', detail: 'Anonyme et gratuit', icone: MessagesSquare },
  { to: '/aider-un-proche', libelle: 'Aider quelqu’un qui va mal', detail: 'Quoi dire, quoi éviter', icone: HeartHandshake },
];

const MESSAGE_REFUS =
  'Je préfère ne pas répondre à ça ici. Si tu traverses un moment difficile, tu n’as pas à rester seul·e : le bouton « Parler à quelqu’un » juste au-dessus te met en lien avec une personne réelle.';

// Rend le Markdown très limité produit par l'assistant : paragraphes, listes, **gras** et liens internes au site.
function TexteRiche({ texte }) {
  // Filet de sécurité : jamais de tiret long ou moyen à l'écran.
  const blocs = texte.replace(/[ \t]*[—–][ \t]*/g, ', ').split(/\n{2,}/);
  return blocs.map((bloc, i) => {
    const lignes = bloc.split('\n').filter((l) => l.trim());
    if (lignes.length && lignes.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
      const Liste = /^\s*\d/.test(lignes[0]) ? 'ol' : 'ul';
      return (
        <Liste key={i} className={`my-2 space-y-1 pl-5 ${Liste === 'ol' ? 'list-decimal' : 'list-disc'}`}>
          {lignes.map((l, j) => (
            <li key={j}>{enLigne(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>
          ))}
        </Liste>
      );
    }
    return (
      <p key={i} className="my-2 first:mt-0 last:mb-0">
        {lignes.map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {enLigne(l)}
          </Fragment>
        ))}
      </p>
    );
  });
}

// Transforme **gras** et [texte](/lien) en éléments React ; un lien externe reste du texte simple.
function enLigne(ligne) {
  const morceaux = ligne.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return morceaux.map((m, i) => {
    const gras = m.match(/^\*\*([^*]+)\*\*$/);
    if (gras) return <strong key={i} className="font-semibold">{gras[1]}</strong>;
    const lien = m.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (lien) {
      const [, libelle, cible] = lien;
      if (/^\/(?!\/)[\w\-/#?=&.]*$/.test(cible)) {
        return (
          <Link key={i} to={cible} className="font-semibold text-indigo underline decoration-indigo/30 underline-offset-4 hover:decoration-indigo">
            {libelle}
          </Link>
        );
      }
      return <Fragment key={i}>{libelle}</Fragment>;
    }
    return <Fragment key={i}>{m}</Fragment>;
  });
}

// Lit un flux Server-Sent Events renvoyé par POST /api/assistant et appelle surEvenement pour chaque donnée.
async function lireFlux(reponse, surEvenement) {
  const lecteur = reponse.body.getReader();
  const decodeur = new TextDecoder();
  let tampon = '';
  for (;;) {
    const { value, done } = await lecteur.read();
    if (done) break;
    tampon += decodeur.decode(value, { stream: true });
    const evenements = tampon.split('\n\n');
    tampon = evenements.pop();
    for (const ev of evenements) {
      const ligne = ev.split('\n').find((l) => l.startsWith('data: '));
      if (!ligne) continue;
      try {
        surEvenement(JSON.parse(ligne.slice(6)));
      } catch {
        /* événement illisible : ignoré */
      }
    }
  }
}

// Carte affichée dès qu'un signe de danger apparaît dans la conversation : un humain, en un geste.
function CarteSoutien({ niveau, onParler }) {
  return (
    <div role="alert" className="animate-lever rounded-[var(--radius-card)] border border-clay/25 bg-clay-tint p-4 text-ink">
      <p className="font-display text-[1.05rem] font-semibold leading-snug">
        {niveau === 'protection' ? 'Si quelqu’un te fait du mal, ce n’est jamais ta faute.' : 'Ce que tu vis compte. Tu n’as pas à porter ça seul·e.'}
      </p>
      <p className="mt-1 text-[0.92rem] text-ink-soft">
        {niveau === 'protection'
          ? 'Tu as le droit d’être protégé·e. Une personne de confiance peut t’aider à faire cesser ça.'
          : 'Une vraie personne peut t’écouter maintenant, sans te juger.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={onParler} className="btn btn-clay btn-sm">
          <LifeBuoy size={16} aria-hidden="true" /> Parler à quelqu’un
        </button>
        {SECOURS.map((s) => (
          <a key={s.numero} href={`tel:${s.numero}`} className="btn btn-contour btn-sm">
            <Phone size={15} aria-hidden="true" /> {s.numero} <span className="sr-only">{s.nom}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

// Assistant Dhiki : bouton flottant + panneau de discussion (IA Claude, streaming) ou mode guidé si l'IA est indisponible.
export default function Assistant() {
  const { pathname } = useLocation();
  const { ouvrirUrgence } = useUrgence();
  const [ouvert, setOuvert] = useState(false);
  const [disponible, setDisponible] = useState(null); // null = inconnu, true/false ensuite
  const [messages, setMessages] = useState([]);
  const [saisie, setSaisie] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [risque, setRisque] = useState(null);
  const [erreur, setErreur] = useState('');
  const panneau = useRef(null);
  const champ = useRef(null);
  const fil = useRef(null);
  const controleur = useRef(null);
  const declencheur = useRef(null);
  const idTitre = useId();

  // Ouverture depuis n'importe où sur le site : window.dispatchEvent(new CustomEvent('dhiki:assistant', { detail: { message } })).
  useEffect(() => {
    const surDemande = (e) => {
      declencheur.current = document.activeElement;
      setOuvert(true);
      if (e.detail?.message) setSaisie(e.detail.message);
    };
    window.addEventListener('dhiki:assistant', surDemande);
    return () => window.removeEventListener('dhiki:assistant', surDemande);
  }, []);

  // Vérifie une fois, à la première ouverture, si l'IA est configurée côté serveur.
  useEffect(() => {
    if (!ouvert || disponible !== null) return;
    api('/assistant')
      .then((d) => setDisponible(Boolean(d?.disponible)))
      .catch(() => setDisponible(false));
  }, [ouvert, disponible]);

  // Échap ferme, le focus va au champ de saisie, et revient au bouton à la fermeture.
  useEffect(() => {
    if (!ouvert) return undefined;
    const precedent = declencheur.current ?? document.activeElement;
    const id = setTimeout(() => (champ.current ?? panneau.current?.querySelector('button'))?.focus(), 60);
    const surTouche = (e) => {
      if (e.key === 'Escape') setOuvert(false);
    };
    document.addEventListener('keydown', surTouche);
    const mobile = window.matchMedia('(max-width: 639px)').matches;
    if (mobile) document.body.classList.add('no-scroll');
    return () => {
      clearTimeout(id);
      document.removeEventListener('keydown', surTouche);
      document.body.classList.remove('no-scroll');
      precedent?.focus?.();
    };
  }, [ouvert]);

  // Une fois la disponibilité connue, place le curseur dans le champ de saisie.
  useEffect(() => {
    if (ouvert && disponible) champ.current?.focus();
  }, [ouvert, disponible]);

  // Ferme le panneau quand on change de page via un lien de l'assistant.
  useEffect(() => {
    setOuvert(false);
  }, [pathname]);

  // Garde le dernier message visible pendant le streaming.
  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: enCours ? 'auto' : 'smooth' });
  }, [messages, risque, enCours]);

  useEffect(() => () => controleur.current?.abort(), []);

  const envoyer = useCallback(
    async (texteBrut) => {
      const texte = texteBrut.trim().slice(0, 2000);
      if (!texte || enCours) return;
      setErreur('');
      setSaisie('');
      const historique = messages.filter((m) => m.content).slice(-MAX_HISTORIQUE);
      const envoi = [...historique, { role: 'user', content: texte }];
      setMessages([...envoi, { role: 'assistant', content: '' }]);
      setEnCours(true);

      const ctrl = new AbortController();
      controleur.current = ctrl;
      let recu = '';
      let echec = '';
      try {
        const reponse = await fetch(`${BASE_URL}/assistant`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: envoi.map(({ role, content }) => ({ role, content })) }),
          signal: ctrl.signal,
        });
        if (reponse.status === 503) {
          setDisponible(false);
          echec = 'L’assistant fait une pause. Voici d’autres façons d’avancer.';
        } else if (!reponse.ok || !reponse.body) {
          const corps = await reponse.json().catch(() => null);
          echec = corps?.error?.message ?? 'Je n’arrive pas à répondre pour le moment. Réessaie dans un instant.';
        } else {
          await lireFlux(reponse, (ev) => {
            if (ev.type === 'risque') setRisque((r) => (r === 'crise' ? r : ev.niveau));
            if (ev.type === 'texte') {
              recu += ev.texte;
              setMessages((ms) => [...ms.slice(0, -1), { role: 'assistant', content: recu }]);
            }
            if (ev.type === 'fin' && ev.refus) {
              recu = MESSAGE_REFUS;
              setMessages((ms) => [...ms.slice(0, -1), { role: 'assistant', content: recu }]);
            }
            if (ev.type === 'erreur') echec = ev.message;
          });
        }
      } catch (e) {
        if (e.name === 'AbortError') return;
        echec = 'Connexion impossible. Vérifie ton réseau et réessaie.';
      } finally {
        setEnCours(false);
        controleur.current = null;
      }
      // En cas d'échec sans réponse, on retire l'échange et on rend le texte pour pouvoir réessayer.
      if (echec && !recu) {
        setMessages(historique);
        setSaisie(texte);
        setErreur(echec);
      }
    },
    [enCours, messages],
  );

  // Efface la conversation (rien n'est stocké ailleurs que dans cette page).
  function recommencer() {
    controleur.current?.abort();
    setMessages([]);
    setRisque(null);
    setErreur('');
    setEnCours(false);
    champ.current?.focus();
  }

  function parlerAQuelquUn() {
    setOuvert(false);
    ouvrirUrgence();
  }

  const guide = disponible === false;


  return (
    <>
      {/* Bouton flottant, au-dessus de la barre d'onglets sur mobile */}
      <button
        type="button"
        onClick={(e) => {
          declencheur.current = e.currentTarget;
          setOuvert((o) => !o);
        }}
        aria-expanded={ouvert}
        aria-controls="assistant-dhiki"
        aria-label={ouvert ? 'Fermer la discussion avec Dhiki' : 'Parler à Dhiki'}
        className={`group fixed right-3 z-[95] flex flex-col items-center focus-visible:outline-offset-4 bottom-[calc(74px+env(safe-area-inset-bottom))] lg:right-5 lg:bottom-5 ${ouvert ? 'pointer-events-none scale-90 opacity-0 sm:pointer-events-auto sm:scale-100 sm:opacity-100' : ''}`}
      >
        {/* Mobile : juste le visage de Dhiki, pour ne pas couvrir la page. Ordinateur : Dhiki debout sur son étiquette. */}
        {!ouvert && (
          <>
            <DhikiTete taille={52} className="shadow-[0_8px_20px_-8px_rgb(20_26_74/0.55)] ring-2 ring-paper transition-transform duration-300 group-active:scale-95 lg:hidden" />
            <DhikiEnPied hauteur={104} className="pointer-events-none relative z-0 -mb-2 hidden drop-shadow-[0_6px_8px_rgb(10_12_39/0.25)] transition-transform duration-300 group-hover:-translate-y-1 lg:block" />
          </>
        )}
        <span className={`relative z-10 items-center gap-1.5 rounded-full bg-indigo px-3 py-1 text-[0.78rem] font-semibold whitespace-nowrap text-on-indigo shadow-[0_10px_24px_-8px_rgb(20_26_74/0.6)] transition-colors group-hover:brightness-110 ${ouvert ? 'flex' : 'hidden lg:flex'}`}>
          {ouvert && <X size={15} aria-hidden="true" />}
          {ouvert ? 'Fermer' : 'Je t’écoute'}
        </span>
      </button>

      {ouvert && (
        <section
          id="assistant-dhiki"
          ref={panneau}
          role="dialog"
          aria-labelledby={idTitre}
          className="fixed inset-0 z-[150] flex animate-lever flex-col bg-paper sm:inset-auto sm:right-4 sm:bottom-[calc(76px+env(safe-area-inset-bottom))] sm:h-[min(640px,calc(100dvh-170px))] sm:w-[400px] sm:overflow-hidden sm:rounded-[var(--radius-panel)] sm:border sm:border-line sm:shadow-[0_30px_80px_-24px_rgb(20_26_74/0.45)] lg:right-6 lg:bottom-24"
        >
          {/* En-tête */}
          <header className="relative flex items-center gap-3 overflow-hidden bg-indigo-deep px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-3.5 text-white">
            <div className="absolute inset-x-0 bottom-0 flex h-1" aria-hidden="true">
              {['bg-gold', 'bg-palm', 'bg-clay', 'bg-lagoon', 'bg-gold', 'bg-lilac', 'bg-palm', 'bg-clay'].map((c, i) => (
                <span key={i} className={`flex-1 ${c}`} />
              ))}
            </div>
            <DhikiTete taille={42} />
            <div className="min-w-0 flex-1">
              <h2 id={idTitre} className="font-display text-[1.08rem] font-semibold leading-tight text-white">
                Dhiki <span className="ml-1 rounded-full bg-white/15 px-2 py-0.5 align-middle text-[0.68rem] font-semibold tracking-wide">IA</span>
              </h2>
              <p className="truncate text-[0.8rem] text-white/70">{guide ? 'Je t’oriente sur le site' : 'Un espace pour vider ton sac'}</p>
            </div>
            {messages.length > 0 && !guide && (
              <button type="button" onClick={recommencer} className="btn-icone text-white/80 hover:bg-white/10 hover:text-white" aria-label="Effacer la conversation" title="Effacer la conversation">
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => setOuvert(false)} className="btn-icone text-white/80 hover:bg-white/10 hover:text-white" aria-label="Fermer l’assistant">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          {/* Fil de discussion */}
          <div ref={fil} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5" aria-live="polite" aria-busy={enCours}>
            {disponible === null && <p className="text-center text-[0.9rem] text-ink-faint">Un instant…</p>}

            {guide && (
              <div className="animate-fondu space-y-4">
                <div className="flex justify-center pt-1">
                  <DhikiEnPied hauteur={165} />
                </div>
                <p className="text-[0.98rem] leading-relaxed text-ink">
                  Bonjour 👋 Je ne peux pas discuter pour le moment, mais je peux t’emmener au bon endroit. Qu’est-ce qui t’aiderait ?
                </p>
                <ul className="space-y-2">
                  {PISTES.map(({ to, libelle, detail, icone: Icone }) => (
                    <li key={to}>
                      <Link to={to} className="carte-interactive flex items-center gap-3 p-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-tint text-indigo">
                          <Icone size={19} aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block text-[0.95rem] font-semibold text-ink">{libelle}</span>
                          <span className="block text-[0.82rem] text-ink-faint">{detail}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <CarteSoutien niveau="crise" onParler={parlerAQuelquUn} />
              </div>
            )}

            {disponible && messages.length === 0 && (
              <div className="animate-fondu">
                <div className="mb-3 flex justify-center pt-2">
                  <DhikiEnPied hauteur={185} />
                </div>
                <p className="font-display text-[1.35rem] font-semibold leading-tight text-ink">Salut, moi c’est Dhiki.</p>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">
                  Tu peux m’écrire ce qui te pèse, comme à un·e ami·e. Je t’écoute, je t’aide à y voir plus clair et je te montre ce qui peut t’aider sur le site.
                </p>
                <p className="mt-4 mb-2 text-[0.82rem] font-semibold text-ink-faint">Pour commencer :</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => envoyer(s)} className="puce text-left hover:border-indigo hover:text-indigo">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="ml-10 flex justify-end">
                  <p className="rounded-[1.25rem] rounded-br-md bg-indigo px-4 py-2.5 text-[0.95rem] leading-relaxed whitespace-pre-wrap text-on-indigo">{m.content}</p>
                </div>
              ) : (
                <div key={i} className="mr-6 flex gap-2.5">
                  <span className="mt-0.5 shrink-0" aria-hidden="true">
                    <DhikiTete taille={30} />
                  </span>
                  <div className="min-w-0 rounded-[1.25rem] rounded-tl-md border border-line bg-surface px-4 py-2.5 text-[0.95rem] leading-relaxed text-ink">
                    {m.content ? (
                      <TexteRiche texte={m.content} />
                    ) : (
                      <span className="flex gap-1 py-1.5" aria-label="Dhiki écrit">
                        {[0, 1, 2].map((d) => (
                          <span key={d} className="h-2 w-2 animate-pulse rounded-full bg-ink-faint" style={{ animationDelay: `${d * 180}ms` }} />
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              ),
            )}

            {risque && !guide && <CarteSoutien niveau={risque} onParler={parlerAQuelquUn} />}

            {erreur && (
              <p role="alert" className="rounded-xl bg-surface-2 px-4 py-3 text-[0.9rem] text-ink-soft">
                {erreur}
              </p>
            )}
          </div>

          {/* Saisie */}
          {disponible && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                envoyer(saisie);
              }}
              className="border-t border-line bg-surface px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <div className="flex items-end gap-2 rounded-[1.4rem] border border-line bg-paper py-1.5 pr-1.5 pl-4 focus-within:border-indigo">
                <label htmlFor="assistant-saisie" className="sr-only">
                  Ton message
                </label>
                <textarea
                  id="assistant-saisie"
                  ref={champ}
                  value={saisie}
                  onChange={(e) => setSaisie(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      envoyer(saisie);
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder="Écris ce que tu ressens…"
                  className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[0.95rem] text-ink outline-none [field-sizing:content] placeholder:text-ink-faint"
                />
                <button type="submit" disabled={!saisie.trim() || enCours} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo text-on-indigo transition-opacity disabled:opacity-35" aria-label="Envoyer">
                  <ArrowUp size={19} aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2 px-1 text-center text-[0.74rem] leading-snug text-ink-faint">
                Dhiki est une IA, pas un·e psychologue. Rien n’est enregistré. En danger : appelle le 117 ou le 118.
              </p>
            </form>
          )}
        </section>
      )}
    </>
  );
}
