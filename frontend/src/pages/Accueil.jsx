import { ArrowRight, ArrowUp } from 'lucide-react';
import { Link } from 'react-router';
import { CarteOutil, CarteTheme, Chargement, EnteteSection } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { themeDe } from '../lib/themes.js';
import MeteoDuJour from './accueil/MeteoDuJour.jsx';
import MytheRealite from './accueil/MytheRealite.jsx';
import Ouverture from './accueil/Ouverture.jsx';

// Ce que les jeunes nous disent : affiché en bandeau pour dire « tu n'es pas le seul ».
const PHRASES = [
  'Je stresse avant chaque examen',
  'Mes parents ne me comprennent pas',
  'Je n’arrive plus à dormir',
  'J’ai perdu quelqu’un',
  'Je me compare tout le temps sur les réseaux',
  'Je me sens seul·e même entouré·e',
  'J’ai peur de décevoir',
  'Je ne sais pas ce que je veux faire',
  'Je m’énerve pour un rien',
];

// Page d'accueil.
export default function Accueil() {
  return (
    <>
      <Ouverture />
      <MeteoDuJour />
      <Themes />
      <Bandeau />
      <OutilsExpress />
      <MytheRealite />
      <Voix />
      <QuestionsPro />
      <Entraide />
    </>
  );
}

// Mosaïque des thèmes : la première affiche est grande, les autres forment une grille vivante.
function Themes() {
  const { data: rubriques, loading } = useApi('/rubriques');
  return (
    <section className="conteneur pb-20 sm:pb-28" aria-labelledby="themes-titre">
      <EnteteSection
        id="themes-titre"
        titre="Ce qui te traverse a un nom."
        intro="Huit thèmes pour comprendre ce qui se passe en toi, avec des mots simples et des outils concrets."
        action={
          <Link to="/explorer" className="btn btn-contour">
            Tout explorer
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        }
      />
      {loading && <div className="squelette h-[520px] rounded-(--radius-panel)" />}
      {rubriques && (
        <div className="grid auto-rows-[minmax(250px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rubriques.map((r, i) => (
            <CarteTheme key={r.slug} rubrique={r} grande={i === 0} className={i === 0 ? 'sm:col-span-2 sm:row-span-2' : i === 5 ? 'lg:col-span-2' : ''} />
          ))}
        </div>
      )}
    </section>
  );
}

// Bandeau défilant de phrases réelles (pause au survol, figé si les animations sont réduites).
function Bandeau() {
  const liste = [...PHRASES, ...PHRASES];
  return (
    <section className="overflow-hidden border-y border-line bg-surface py-6" aria-label="Ce que les jeunes confient à Dhiki">
      <ul className="flex w-max animate-defile gap-10 hover:[animation-play-state:paused] motion-reduce:animate-none">
        {liste.map((p, i) => (
          <li key={i} className="flex items-center gap-10 font-quote text-[clamp(1.5rem,3vw,2.1rem)] whitespace-nowrap text-ink" aria-hidden={i >= PHRASES.length}>
            « {p} »
            <span className="size-2.5 rotate-45 bg-gold" aria-hidden="true" />
          </li>
        ))}
      </ul>
      <p className="conteneur mt-4 text-[0.98rem] text-ink-soft">Si l’une de ces phrases te parle, tu es au bon endroit.</p>
    </section>
  );
}

// Rail d'outils courts : chaque carte montre ce qu'on va faire (animation) et combien de temps ça prend.
function OutilsExpress() {
  const { data: exercices, error } = useApi('/exercices');
  if (error) return null;
  return (
    <section className="py-20 sm:py-28" aria-labelledby="outils-titre">
      <div className="conteneur">
        <EnteteSection
          id="outils-titre"
          titre="Des outils pour tout de suite."
          intro="De deux à dix minutes, sans rien installer. Pour calmer le corps, vider sa tête ou mieux se comprendre."
          action={
            <Link to="/outils" className="btn btn-contour">
              Tous les outils
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          }
        />
      </div>
      {!exercices ? (
        <div className="conteneur">
          <Chargement />
        </div>
      ) : (
        <ul className="masquer-defilement flex snap-x snap-mandatory scroll-px-[max(1.25rem,calc((100%-1240px)/2+2rem))] gap-4 overflow-x-auto px-[max(1.25rem,calc((100%-1240px)/2+2rem))] pt-2 pb-6">
          {exercices
            .filter((e) => e.rubrique && e.slug !== 'respiration-urgence')
            .slice(0, 10)
            .map((e) => (
              <li key={e.slug} className="w-[72vw] max-w-[270px] shrink-0 snap-start">
                <CarteOutil exercice={e} className="aspect-[4/5]" />
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}

const INCLINAISONS = ['-1.4deg', '1deg', '-0.6deg', '1.6deg', '-1deg', '0.7deg'];

// Témoignages : des mots épinglés au mur, chacun sur le papier de son thème.
function Voix() {
  const { data: temoignages, error } = useApi('/temoignages?limit=6');
  if (error || (temoignages && temoignages.length === 0)) return null;
  return (
    <section className="conteneur py-20 sm:py-28" aria-labelledby="voix-titre">
      <EnteteSection id="voix-titre" titre="Ils et elles en parlent." intro="Ce que tu vis, d’autres l’ont traversé avant toi. Leurs mots peuvent aider." />
      {!temoignages ? (
        <Chargement />
      ) : (
        <div className="grid items-start gap-x-7 gap-y-10 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {temoignages.map((tm, i) => {
            const t = themeDe(tm.rubrique?.slug);
            return (
              <figure
                key={i}
                className="relative rounded-[6px] px-7 pt-10 pb-7 shadow-[0_18px_40px_-28px_rgb(20_26_74/0.6)] transition-transform duration-500 hover:rotate-0"
                style={{ background: t.teinte, color: t.encre, rotate: INCLINAISONS[i % INCLINAISONS.length] }}
              >
                {/* Ruban adhésif tissé */}
                <span className="absolute -top-3 left-1/2 flex h-6 w-24 -translate-x-1/2 -rotate-3 overflow-hidden opacity-90" aria-hidden="true">
                  {['#f2b33d', '#16735a', '#f2b33d', '#c2412a', '#f2b33d', '#2b3990'].map((c, j) => (
                    <span key={j} className="flex-1" style={{ background: c }} />
                  ))}
                </span>
                <blockquote className="font-quote text-[clamp(1.4rem,2.2vw,1.7rem)] leading-[1.25]">« {tm.citation} »</blockquote>
                <figcaption className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] opacity-80">
                  <strong className="font-semibold">{tm.auteurLibelle}</strong>
                  {tm.rubrique && (
                    <Link to={`/rubriques/${tm.rubrique.slug}`} className="underline underline-offset-4">
                      {tm.rubrique.nom}
                    </Link>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </section>
  );
}

const ETAPES = [
  { titre: 'Tu écris, sans ton nom', texte: 'Pas de compte, pas d’e-mail, pas de numéro.' },
  { titre: 'Tu gardes ton code secret', texte: 'Il te donne accès à la réponse. Toi seul·e le connais.' },
  { titre: 'Un·e psychologue te répond', texte: 'Des professionnel·les formé·es, en général sous 48 h.' },
];

// « Une question que tu n'oses poser à personne ? » : le parcours montré tel qu'il se passe vraiment.
function QuestionsPro() {
  const { data: questions } = useApi('/questions/publiques?parPage=6');
  const exemple = (questions ?? []).find((q) => q.statut === 'repondue' && q.reponse);
  return (
    <section className="conteneur" aria-labelledby="questions-titre">
      <div className="grid gap-12 overflow-hidden rounded-[2.5rem] bg-indigo-tint p-7 sm:p-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:p-16">
        <div>
          <h2 id="questions-titre" className="titre-section">
            Une question que tu n’oses poser à personne&nbsp;?
          </h2>
          <ol className="mt-10 grid gap-7">
            {ETAPES.map(({ titre, texte }, i) => (
              <li key={titre} className="grid grid-cols-[3rem_1fr] items-baseline">
                <span className="font-quote text-[3.2rem] leading-none text-indigo" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <strong className="block text-[1.12rem] font-semibold">{titre}</strong>
                  <span className="text-ink-soft">{texte}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link to="/questions" className="btn btn-indigo mt-10">
            Poser ma question
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        {/* Le parcours en vrai : la question, le code, la réponse */}
        <div className="relative grid content-center gap-0" aria-label={exemple ? 'Une question réelle et sa réponse' : 'Exemple de parcours'}>
          <article className="relative z-10 -rotate-1 rounded-3xl bg-surface p-6 shadow-soft sm:mr-10">
            <p className="text-[0.82rem] font-semibold text-ink-faint">Question anonyme{exemple?.rubrique ? ` · ${exemple.rubrique.nom}` : ''}</p>
            <p className="mt-2 font-quote text-[1.45rem] leading-snug text-ink">
              {exemple ? exemple.contenu : 'Est-ce que c’est normal de pleurer sans raison avant les examens ?'}
            </p>
          </article>
          <div className="relative z-20 mx-6 -my-2 flex rotate-[0.6deg] items-stretch overflow-hidden rounded-2xl bg-indigo-deep text-white shadow-soft sm:mx-14">
            <div className="flex-1 px-5 py-4">
              <p className="text-[0.78rem] text-white/60">Ton code secret</p>
              <p className="font-mono text-[1.2rem] font-semibold tracking-[0.12em]">K7Q2-MANGUE</p>
            </div>
            <div className="flex items-center border-l-2 border-dashed border-white/25 px-5 text-[0.82rem] text-white/70">toi seul·e</div>
          </div>
          <article className="relative z-10 rotate-[0.8deg] rounded-3xl bg-surface p-6 shadow-soft sm:ml-10">
            <p className="text-[0.82rem] font-semibold text-palm">Réponse d’un·e psychologue Dhiki</p>
            <p className="mt-2 line-clamp-4 text-ink-soft">
              {exemple
                ? exemple.reponse
                : 'Oui, c’est fréquent. Le stress s’accumule et les larmes sont une façon pour le corps de relâcher la pression. Ce que tu peux essayer…'}
            </p>
          </article>
          {!exemple && <p className="mt-4 text-center text-[0.85rem] text-ink-faint">Exemple. Le code est différent pour chaque question.</p>}
        </div>
      </div>
    </section>
  );
}

const PHRASES_AIDE = ['Je suis là. Tu peux tout me dire.', 'Tu n’es pas obligé·e d’en parler maintenant.', 'Tu veux qu’on cherche de l’aide ensemble ?'];
const PHRASES_EVITER = ['Arrête, d’autres vivent pire.', 'C’est dans ta tête.', 'Tu exagères.'];

// Deux portes d'entrée : aider un·e proche (avec les mots qui aident), et parler à l'assistant (aperçu réel).
function Entraide() {
  return (
    <section className="conteneur grid gap-5 pt-20 sm:pt-28 lg:grid-cols-[7fr_5fr]" aria-label="Autres façons d’être accompagné·e">
      <article className="flex flex-col rounded-(--radius-panel) p-7 sm:p-10" style={{ background: '#f8d2c4', color: '#45150a' }}>
        <p className="text-[0.9rem] font-semibold opacity-70">Pour celles et ceux qui aident</p>
        <h2 className="mt-2 text-[clamp(1.8rem,3.4vw,2.5rem)] font-bold" style={{ color: '#45150a' }}>
          Un·e ami·e ne va pas bien&nbsp;?
        </h2>
        <p className="mt-2 max-w-[44ch] opacity-80">Tu n’as pas besoin d’avoir les mots parfaits. Juste d’éviter ceux qui ferment la porte.</p>
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <p className="mb-3 text-[0.88rem] font-semibold">Ce qui aide</p>
            <ul className="grid gap-2.5">
              {PHRASES_AIDE.map((p) => (
                <li key={p} className="w-fit rounded-2xl rounded-bl-md bg-white/70 px-4 py-2.5 font-quote text-[1.2rem] leading-snug">
                  « {p} »
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[0.88rem] font-semibold">Ce qui blesse sans le vouloir</p>
            <ul className="grid gap-2.5">
              {PHRASES_EVITER.map((p) => (
                <li key={p} className="w-fit px-1 py-1 font-quote text-[1.2rem] leading-snug line-through decoration-[#c2412a]/70 decoration-[1.5px] opacity-85">
                  « {p} »
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link to="/aider-un-proche" className="group mt-9 inline-flex w-fit items-center gap-2 font-semibold underline decoration-current/30 underline-offset-[6px] hover:decoration-current">
          Le guide pour aider un·e proche
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </article>

      <article className="flex flex-col rounded-(--radius-panel) bg-[#1f2660] p-7 text-white sm:p-10">
        <p className="text-[0.9rem] font-semibold text-white/60">Dhiki · assistant IA</p>
        <h2 className="mt-2 text-[clamp(1.8rem,3.4vw,2.5rem)] font-bold text-white">Pas sûr·e de par où commencer&nbsp;?</h2>
        <div className="mt-7 grid gap-3" aria-hidden="true">
          <p className="ml-auto max-w-[85%] rounded-[1.2rem] rounded-br-md bg-[#3b4bb5] px-4 py-2.5 text-[0.95rem]">Je dors mal depuis les examens, ma tête tourne</p>
          <p className="max-w-[90%] rounded-[1.2rem] rounded-tl-md bg-white/10 px-4 py-2.5 text-[0.95rem] text-white/90">
            Ça doit être épuisant. On peut essayer une respiration de 4 minutes pour t’endormir, ou tu préfères m’en dire plus ?
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('dhiki:assistant'))}
          className="mt-auto flex w-full items-center justify-between gap-3 rounded-full border border-white/20 bg-white/8 py-2 pr-2 pl-5 text-left text-white/70 transition-colors hover:border-white/40 hover:bg-white/12"
          style={{ marginTop: '2rem' }}
        >
          Écris à Dhiki…
          <span className="flex size-10 items-center justify-center rounded-full bg-gold text-[#161a2e]">
            <ArrowUp size={19} aria-hidden="true" />
          </span>
        </button>
        <p className="mt-3 text-[0.82rem] text-white/50">C’est une IA, pas un·e psy. Elle te le dira toujours.</p>
      </article>
    </section>
  );
}
