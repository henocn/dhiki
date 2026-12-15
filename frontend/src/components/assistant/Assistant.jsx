import { ArrowUp, LifeBuoy, Phone, RotateCcw, Search, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { api } from '../../lib/api.js';
import { SECOURS } from '../../content/aide.js';
import { useUrgence } from '../urgence/UrgenceContext.jsx';
import { DhikiEnPied, DhikiTete } from './Mascotte.jsx';

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const MAX_HISTORIQUE = 28; // + le nouveau message = 29 (le serveur en accepte 30)

const MESSAGE_REFUS =
  'Je préfère ne pas répondre à ça ici. Si tu traverses un moment difficile, tu n’as pas à rester seul·e : le bouton « Urgence » en haut te met en lien avec une personne réelle.';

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
      <p className="font-display text-[1.05rem] leading-snug">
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

// Assistant Dhiki : bouton flottant + un panneau réduit à un champ. Avec l'IA (Claude, streaming) on discute ; sans elle, le champ cherche dans le site.
export default function Assistant() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { ouvrirUrgence } = useUrgence();
  const [ouvert, setOuvert] = useState(false);
  // Sur téléphone, le visage de Dhiki s'efface quand on fait défiler vers le bas pour ne pas couvrir le texte.
  const [efface, setEfface] = useState(false);
  useEffect(() => {
    let dernier = window.scrollY;
    const surDefilement = () => {
      const y = window.scrollY;
      if (Math.abs(y - dernier) < 8) return;
      setEfface(y > dernier && y > 120);
      dernier = y;
    };
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => window.removeEventListener('scroll', surDefilement);
  }, []);
  const [disponible, setDisponible] = useState(null); // null = inconnu, true/false ensuite
  const [messages, setMessages] = useState([]);
  const [saisie, setSaisie] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [risque, setRisque] = useState(null);
  const [erreur, setErreur] = useState('');
  const [trouves, setTrouves] = useState(null); // résultats de recherche, quand l'IA n'est pas branchée
  const panneau = useRef(null);
  const champ = useRef(null);
  const fil = useRef(null);
  const controleur = useRef(null);
  // Fil de la conversation côté Dify (renvoyé par le serveur au premier échange), oublié quand on efface.
  const session = useRef({});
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
    if (ouvert && disponible !== null) champ.current?.focus();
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
          body: JSON.stringify({ messages: envoi.map(({ role, content }) => ({ role, content })), ...session.current }),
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
              recu = ev.remplace ? ev.texte : recu + ev.texte;
              setMessages((ms) => [...ms.slice(0, -1), { role: 'assistant', content: recu }]);
            }
            if (ev.type === 'fin' && ev.conversationId) session.current = { conversationId: ev.conversationId, personne: ev.personne };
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
    session.current = {};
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
  // Tant qu'il n'y a pas d'échange, le panneau se réduit à son champ.
  const compact = messages.length === 0;

  // Sans IA, le champ cherche dans le site (thèmes, lectures, outils).
  useEffect(() => {
    const terme = saisie.trim();
    if (!guide || !ouvert || terme.length < 2) {
      setTrouves(null);
      return undefined;
    }
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => {
      api(`/recherche?q=${encodeURIComponent(terme)}`, { signal: ctrl.signal })
        .then((d) =>
          setTrouves(
            [
              ...(d.rubriques ?? []).map((r) => ({ libelle: r.nom, to: `/rubriques/${r.slug}`, genre: 'Thème' })),
              ...(d.exercices ?? []).map((x) => ({ libelle: x.titre, to: `/exercices/${x.slug}`, genre: 'Outil' })),
              ...(d.articles ?? []).map((a) => ({ libelle: a.titre, to: `/articles/${a.slug}`, genre: 'Lecture' })),
            ].slice(0, 5),
          ),
        )
        .catch((e) => e.name !== 'AbortError' && setTrouves([]));
    }, 200);
    return () => {
      clearTimeout(minuteur);
      ctrl.abort();
    };
  }, [guide, ouvert, saisie]);

  // Entrée : envoie le message à l'IA, ou ouvre le premier résultat en mode recherche.
  function valider() {
    if (!guide) return envoyer(saisie);
    if (trouves?.[0]) navigate(trouves[0].to);
    return undefined;
  }

  return (
    <>
      {/* Bouton flottant, au-dessus de la barre d'onglets sur mobile. Il s'efface quand le panneau est ouvert. */}
      <button
        type="button"
        onClick={(e) => {
          declencheur.current = e.currentTarget;
          setOuvert(true);
        }}
        aria-expanded={ouvert}
        aria-controls="assistant-dhiki"
        aria-label="Parler à Dhiki"
        className={`group fixed right-3 z-[95] flex flex-col items-center transition-[opacity,transform] duration-200 focus-visible:outline-offset-4 bottom-[calc(16px+env(safe-area-inset-bottom))] lg:right-5 lg:bottom-5 ${ouvert ? 'pointer-events-none scale-90 opacity-0' : efface ? 'max-lg:pointer-events-none max-lg:translate-y-3 max-lg:opacity-0' : ''}`}
      >
        {/* Mobile : juste le visage de Dhiki, pour ne pas couvrir la page. Ordinateur : Dhiki debout sur son étiquette. */}
        <DhikiTete taille={46} className="shadow-[0_8px_20px_-8px_rgb(20_26_74/0.55)] ring-2 ring-paper transition-transform duration-300 group-active:scale-95 lg:hidden" />
        <DhikiEnPied hauteur={104} className="pointer-events-none relative z-0 -mb-2 hidden drop-shadow-[0_6px_8px_rgb(10_12_39/0.25)] transition-transform duration-300 group-hover:-translate-y-1 lg:block" />
        <span className="relative z-10 hidden items-center rounded-full bg-indigo px-3 py-1 text-[0.78rem] font-semibold whitespace-nowrap text-on-indigo shadow-[0_10px_24px_-8px_rgb(20_26_74/0.6)] transition-colors group-hover:brightness-110 lg:flex">Je t’écoute</span>
      </button>

      {ouvert && (
        <section
          id="assistant-dhiki"
          ref={panneau}
          role="dialog"
          aria-labelledby={idTitre}
          className={`fixed z-[150] flex animate-lever flex-col overflow-hidden border-line bg-surface shadow-[0_24px_60px_-22px_rgb(20_26_74/0.4)] sm:inset-auto sm:right-4 sm:bottom-[calc(16px+env(safe-area-inset-bottom))] sm:w-[430px] sm:rounded-[10px] sm:border lg:right-6 lg:bottom-6 ${
            compact ? 'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[10px] border-t' : 'inset-0 sm:h-[min(620px,calc(100dvh-120px))]'
          }`}
        >
          {/* En-tête : un nom et une croix */}
          <header className={`flex items-center gap-2 pr-2.5 pl-5 ${compact ? 'pt-3' : 'border-b border-line pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5'}`}>
            <DhikiTete taille={34} />
            <h2 id={idTitre} className="ml-1 min-w-0 flex-1 font-display text-[1.3rem] leading-tight text-ink">
              Dhiki
              {disponible && <span className="ml-2 font-sans text-[0.82rem] text-ink-faint">IA</span>}
            </h2>
            {!compact && (
              <button type="button" onClick={parlerAQuelquUn} className="min-h-11 cursor-pointer px-2.5 text-[0.95rem] font-semibold text-clay underline-offset-4 hover:underline">
                Urgence
              </button>
            )}
            {!compact && (
              <button type="button" onClick={recommencer} className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink" aria-label="Effacer la conversation" title="Effacer la conversation">
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => setOuvert(false)} className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink" aria-label="Fermer l’assistant">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          {/* Fil de discussion : seulement quand il y a quelque chose à montrer */}
          {(!compact || risque || erreur) && (
            <div ref={fil} className={`space-y-4 overflow-y-auto overscroll-contain px-5 ${compact ? 'pt-2' : 'flex-1 py-5'}`} aria-live="polite" aria-busy={enCours}>
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="ml-10 flex justify-end">
                    <p className="rounded-lg bg-indigo px-4 py-2.5 text-[1rem] leading-relaxed whitespace-pre-wrap text-on-indigo">{m.content}</p>
                  </div>
                ) : (
                  <div key={i} className="mr-8 min-w-0 text-[1rem] leading-relaxed text-ink">
                    {m.content ? (
                      <TexteRiche texte={m.content} />
                    ) : (
                      <span className="flex gap-1 py-1.5" aria-label="Dhiki écrit">
                        {[0, 1, 2].map((d) => (
                          <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-faint" style={{ animationDelay: `${d * 180}ms` }} />
                        ))}
                      </span>
                    )}
                  </div>
                ),
              )}

              {risque && !guide && <CarteSoutien niveau={risque} onParler={parlerAQuelquUn} />}

              {erreur && (
                <p role="alert" className="rounded-lg bg-surface-2 px-3.5 py-2.5 text-[0.9rem] text-ink-soft">
                  {erreur}
                </p>
              )}
            </div>
          )}

          {/* Le champ : tout le panneau, tant qu'on n'a rien écrit */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              valider();
            }}
            className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-end gap-2 rounded-lg border border-line bg-paper py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-ink-soft">
              <label htmlFor="assistant-saisie" className="sr-only">
                {guide ? 'Que cherches-tu ?' : 'Ton message'}
              </label>
              <textarea
                id="assistant-saisie"
                ref={champ}
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    valider();
                  }
                }}
                rows={1}
                maxLength={guide ? 80 : 2000}
                disabled={disponible === null}
                placeholder={guide ? 'Que cherches-tu ?' : 'Écris ce que tu ressens…'}
                className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[1.05rem] leading-snug text-ink outline-none [field-sizing:content] placeholder:text-ink-faint"
              />
              <button
                type="submit"
                disabled={!saisie.trim() || enCours || (guide && !trouves?.length)}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-indigo text-on-indigo transition-opacity disabled:cursor-default disabled:opacity-30"
                aria-label={guide ? 'Ouvrir le premier résultat' : 'Envoyer'}
              >
                {guide ? <Search size={19} aria-hidden="true" /> : <ArrowUp size={20} aria-hidden="true" />}
              </button>
            </div>

            {guide && trouves && (
              <ul className="mt-2" aria-live="polite">
                {trouves.length === 0 && <li className="px-1 py-3 text-[1rem] text-ink-soft">Rien trouvé. Essaie un autre mot.</li>}
                {trouves.map((t) => (
                  <li key={t.to} className="border-b border-line last:border-b-0">
                    <Link to={t.to} className="flex min-h-12 items-center justify-between gap-3 px-1 py-2.5 text-[1rem] text-ink hover:text-indigo">
                      <span className="min-w-0 truncate font-medium">{t.libelle}</span>
                      <span className="shrink-0 text-[0.85rem] text-ink-faint">{t.genre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {disponible && compact && <p className="mt-2.5 px-1 text-[0.82rem] leading-snug text-ink-faint">Dhiki est une IA, pas un·e psychologue. Rien n’est enregistré.</p>}
          </form>
        </section>
      )}
    </>
  );
}
