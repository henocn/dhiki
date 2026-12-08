import { ArrowRight, Ear, MessageCircleHeart, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { EnTetePage } from '../components/contenus/PageTexte.jsx';
import { NoteEpinglee } from '../components/ui.jsx';
import { useUrgence } from '../components/urgence/UrgenceContext.jsx';
import { SECOURS } from '../content/aide.js';

/*
 * Guide « Aider un·e proche » : repérer, dire, écouter, alerter, se préserver.
 * Contenu À FAIRE RELIRE par un·e professionnel·le de santé mentale avant la mise en ligne.
 */

const SIGNES = [
  { titre: 'Il ou elle s’isole', texte: 'Ne vient plus au foot ou à l’église, ne répond plus sur WhatsApp, reste enfermé·e dans sa chambre.' },
  { titre: 'Son humeur change', texte: 'Plus irritable, triste sans raison apparente, ou ne rit plus aux choses qu’il ou elle aimait.' },
  { titre: 'Son sommeil, son appétit changent', texte: 'Dort tout le temps ou plus du tout, mange beaucoup moins, ou beaucoup plus.' },
  { titre: 'L’école décroche', texte: 'Les notes chutent, sèche les cours, n’a plus envie de rien, même avant le BAC.' },
  { titre: 'Parle de soi durement', citations: ['Je suis un poids.', 'Je ne sers à rien.', 'Vous seriez mieux sans moi.'] },
];

const A_DIRE = [
  { phrase: 'Je vois que tu n’es plus pareil·le depuis quelque temps. Je suis là si tu veux en parler.', pourquoi: 'Tu dis ce que tu remarques, sans accuser.' },
  { phrase: 'On va marcher un peu ce soir ? Juste toi et moi.', pourquoi: 'Un moment à deux, sans pression, aide souvent à parler.' },
  { phrase: 'Ça a l’air vraiment lourd. Merci de me l’avoir dit.', pourquoi: 'Tu accueilles, tu ne minimises pas.' },
  { phrase: 'Est-ce que tu penses à te faire du mal ?', pourquoi: 'Poser la question ne donne pas l’idée. Ça montre que tu peux tout entendre.' },
  { phrase: 'Tu veux qu’on en parle ensemble à ta tantie, ou à l’infirmier·e du lycée ?', pourquoi: 'Tu proposes un adulte de confiance, sans forcer.' },
];

const A_EVITER = [
  { phrase: 'Il y a pire que toi, d’autres n’ont même pas à manger.', pourquoi: 'Comparer fait culpabiliser et ferme la discussion.' },
  { phrase: 'Prie seulement, ça va passer.', pourquoi: 'La foi peut soutenir, mais elle ne remplace ni l’écoute ni l’aide d’un·e pro.' },
  { phrase: 'Un garçon, ça ne pleure pas.', pourquoi: 'Ça apprend à cacher ce qu’on ressent, et à rester seul avec.' },
  { phrase: 'Arrête de faire ton intéressant·e.', pourquoi: 'Ce que vit ton ami·e est réel, même si tu ne le comprends pas.' },
  { phrase: 'Je ne dirai rien à personne, promis.', pourquoi: 'Si sa vie est en danger, tu devras prévenir un adulte. Ne promets pas un secret que tu ne pourras pas garder.' },
];

const ECOUTER = [
  { titre: 'Choisis le bon moment', texte: 'Un endroit calme et discret, quand vous avez du temps. Pas devant toute la classe.' },
  { titre: 'Écoute plus que tu ne parles', texte: 'Les silences ne sont pas gênants : ils laissent de la place pour dire la suite.' },
  { titre: 'Reformule', texte: '« Si je comprends bien, tu te sens… » montre que tu as vraiment entendu.' },
  { titre: 'Ne cherche pas à tout régler', texte: 'Tu n’as pas besoin d’avoir la solution. Être là compte déjà beaucoup.' },
];

const ALERTES = [
  'parle de mourir, de disparaître ou de se faire du mal ;',
  'a un plan, ou les moyens de passer à l’acte ;',
  's’est déjà blessé·e, ou a pris quelque chose ;',
  'te dit qu’on lui fait du mal, à la maison ou ailleurs ;',
  'donne ses affaires ou fait des adieux.',
];

const POUR_TOI = [
  { titre: 'Tu n’es pas son ou sa psy', texte: 'Ton rôle, c’est d’être là et d’orienter. Le reste, c’est le travail des adultes et des pros.' },
  { titre: 'Tu as le droit de dire stop', texte: '« Je tiens à toi, mais c’est trop lourd pour moi seul·e. On demande de l’aide ? » est une phrase juste.' },
  { titre: 'Parles-en toi aussi', texte: 'Porter l’inquiétude pour quelqu’un fatigue. Confie-toi à un adulte, ou pose ta question à un·e pro.' },
  { titre: 'Garde ce qui te fait du bien', texte: 'Tes amis, ton sport, ta musique, ton sommeil. Tu aides mieux quand tu ne t’épuises pas.' },
];

// Papiers pastel de la page : ils gardent leurs couleurs en mode nuit.
const PAPIERS = {
  peche: { fond: '#f8d2c4', encre: '#45150a' },
  menthe: { fond: '#cdebe4', encre: '#0d3a2f' },
  miel: { fond: '#fbe3a6', encre: '#3a2406' },
  ciel: { fond: '#cfe0f7', encre: '#14284a' },
  lilas: { fond: '#dcd8ee', encre: '#221a4d' },
};

// Page « Aider un·e proche ».
export default function AiderUnProche() {
  return (
    <>
      <EnTetePage
        titre="Quand un·e proche ne va pas bien."
        intro="Tu n’as pas besoin d’être psy pour aider. Remarquer, écouter sans juger et savoir vers qui se tourner, c’est déjà énorme. Voici comment faire, en dix minutes de lecture."
        aside={<EnBref />}
      />
      <Signes />
      <DireEviter />
      <Ecouter />
      <Alerter />
      <PrendreSoinDeToi />
    </>
  );
}

// Les trois gestes à retenir, sur une note épinglée en haut de page.
function EnBref() {
  const gestes = [
    { titre: 'Remarquer', texte: 'Un changement qui dure plus de deux semaines.' },
    { titre: 'Écouter', texte: 'Sans juger, sans comparer, sans tout régler.' },
    { titre: 'Orienter', texte: 'Vers un adulte de confiance ou un·e pro.' },
  ];
  const { fond, encre } = PAPIERS.peche;
  return (
    <NoteEpinglee as="div" fond={fond} encre={encre} rang={1} className="mx-auto max-w-[440px] lg:mr-0">
      <p className="text-[0.92rem] font-semibold opacity-70">À retenir, si tu ne lis que ça</p>
      <ol className="mt-4 grid gap-4">
        {gestes.map(({ titre, texte }) => (
          <li key={titre}>
            <strong className="block font-display text-[1.7rem] leading-tight font-semibold">{titre}.</strong>
            <span className="opacity-80">{texte}</span>
          </li>
        ))}
      </ol>
    </NoteEpinglee>
  );
}

// Les signes qui doivent alerter : une liste éditoriale, et à côté le signe qui n'attend pas.
function Signes() {
  return (
    <section className="conteneur pt-8 sm:pt-12" aria-labelledby="signes-titre">
      <h2 id="signes-titre" className="titre-section">
        Les signes qui doivent t’alerter
      </h2>
      <p className="intro-section mt-3">Tout le monde a des mauvais jours. Ce qui compte, c’est quand ça dure, ou quand plusieurs signes s’additionnent.</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <ul className="border-b border-line lg:col-span-7">
          {SIGNES.map(({ titre, texte, citations }) => (
            <li key={titre} className="grid gap-1 border-t border-line py-6 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-8">
              <p className="font-display text-[1.2rem] leading-snug font-semibold">{titre}</p>
              {citations ? (
                <p className="grid gap-1 font-quote text-[1.4rem] leading-snug text-ink">
                  {citations.map((c) => (
                    <span key={c}>« {c} »</span>
                  ))}
                </p>
              ) : (
                <p className="text-ink-soft">{texte}</p>
              )}
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-(--radius-panel) bg-clay-tint p-7 sm:p-9 lg:sticky lg:top-[calc(var(--hauteur-entete)+2rem)] lg:col-span-5" aria-labelledby="mourir-titre">
          <p id="mourir-titre" className="font-display text-[1.6rem] leading-tight font-semibold">
            Il ou elle parle de mourir&nbsp;?
          </p>
          <p className="mt-3 text-[1.05rem]">Même sur le ton de la blague, prends-le au sérieux. N’attends pas de voir si ça passe.</p>
          <a href="#alerter" className="lien mt-6 inline-flex min-h-11 items-center gap-1.5">
            Que faire tout de suite
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </aside>
      </div>
    </section>
  );
}

// Le cœur du guide : quoi dire, quoi éviter, avec de vraies phrases.
function DireEviter() {
  const { fond, encre } = PAPIERS.menthe;
  return (
    <section className="conteneur pt-20 sm:pt-28" aria-labelledby="dire-titre">
      <h2 id="dire-titre" className="titre-section">
        Quoi dire, quoi éviter
      </h2>
      <p className="intro-section mt-3">Les mots simples sont souvent les meilleurs. Et certaines phrases qu’on entend partout blessent, même sans le vouloir.</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="rounded-(--radius-panel) p-6 sm:p-10 lg:col-span-7" style={{ background: fond, color: encre }}>
          <h3 className="text-[1.5rem] font-semibold" style={{ color: encre }}>
            Ce qui aide
          </h3>
          <ul className="mt-6 grid gap-6">
            {A_DIRE.map(({ phrase, pourquoi }) => (
              <li key={phrase}>
                <p className="w-fit max-w-[44ch] rounded-[1.3rem] rounded-bl-md bg-white/75 px-5 py-3 font-quote text-[1.4rem] leading-snug">« {phrase} »</p>
                <p className="mt-2 pl-2 text-[0.96rem] opacity-80">{pourquoi}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-5 lg:pt-10">
          <h3 className="text-[1.5rem] font-semibold">Ce qui blesse, même sans le vouloir</h3>
          <ul className="mt-6 border-b border-line">
            {A_EVITER.map(({ phrase, pourquoi }) => (
              <li key={phrase} className="border-t border-line py-5">
                <p className="font-quote text-[1.35rem] leading-snug text-ink-soft line-through decoration-clay/70 decoration-[1.5px]">« {phrase} »</p>
                <p className="mt-1.5 text-[0.96rem] text-ink">{pourquoi}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// Comment écouter : quatre réflexes numérotés, puis l'exercice d'écoute active.
function Ecouter() {
  return (
    <section className="conteneur pt-20 sm:pt-28" aria-labelledby="ecouter-titre">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <h2 id="ecouter-titre" className="titre-section">
            Comment écouter
          </h2>
          <p className="mt-4 text-ink-soft">Écouter, ça s’apprend. Quelques réflexes suffisent pour que l’autre se sente vraiment entendu·e.</p>
          <Link to="/exercices/ecoute-active" className="btn btn-indigo mt-7">
            <Ear size={18} aria-hidden="true" />
            M’entraîner à l’écoute · 5 min
          </Link>
        </div>
        <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8">
          {ECOUTER.map(({ titre, texte }, i) => (
            <li key={titre} className="grid grid-cols-[3rem_1fr] items-baseline border-t-2 border-gold pt-4">
              <span className="font-quote text-[3rem] leading-none text-ink" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <span className="block text-[1.15rem] font-semibold">{titre}</span>
                <span className="mt-1 block text-ink-soft">{texte}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// Quand alerter un adulte ou les secours : clair, direct, sans dramatiser.
function Alerter() {
  const { ouvrirUrgence } = useUrgence();
  return (
    <section id="alerter" className="conteneur scroll-mt-24 pt-20 sm:pt-28" aria-labelledby="alerter-titre">
      <div className="grid gap-10 rounded-(--radius-panel) bg-indigo-deep p-7 text-white sm:p-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <h2 id="alerter-titre" className="titre-section text-white">
            Quand prévenir un adulte, tout de suite
          </h2>
          <p className="mt-4 text-white/75">Si ton ami·e :</p>
          <ul className="mt-3 grid gap-2 text-[1.08rem]">
            {ALERTES.map((a) => (
              <li key={a} className="flex gap-3">
                <span className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                {a}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-[52ch] text-white/75">
            Ne le ou la laisse pas seul·e. Préviens un adulte de confiance : un parent, un tonton, une tantie, un·e prof, l’infirmier·e scolaire. Ce n’est pas une trahison : c’est le ou la protéger.
          </p>
        </div>
        <div className="grid content-start gap-3 lg:col-span-5">
          <p className="font-display text-[1.2rem] font-semibold text-white">En danger immédiat, appelle :</p>
          {SECOURS.filter((s) => s.numero).map((s) => (
            <a key={s.numero} href={`tel:${s.numero}`} className="flex items-center gap-5 rounded-2xl bg-clay px-6 py-3.5 text-on-clay transition-transform active:scale-[0.98]">
              <span className="font-display text-[2.6rem] leading-none font-semibold tracking-tight">{s.numero}</span>
              <span className="grow font-semibold">{s.nom}</span>
              <Phone size={20} aria-hidden="true" />
            </a>
          ))}
          <p className="mt-5 text-white/75">Tu ne sais pas qui appeler&nbsp;? Dhiki peut prévenir une personne de confiance pour vous.</p>
          <button type="button" onClick={ouvrirUrgence} className="lien-clair w-fit">
            Trouver de l’aide maintenant
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

// Prendre soin de soi quand on aide quelqu'un : quatre notes épinglées, comme des rappels au mur.
function PrendreSoinDeToi() {
  const papiers = [PAPIERS.miel, PAPIERS.ciel, PAPIERS.lilas, PAPIERS.menthe];
  return (
    <section className="conteneur pt-20 sm:pt-28" aria-labelledby="toi-titre">
      <h2 id="toi-titre" className="titre-section">
        Et toi, dans tout ça&nbsp;?
      </h2>
      <p className="intro-section mt-3">Aider quelqu’un qui va mal, c’est beau, et c’est lourd. Tu comptes aussi.</p>
      <ul className="mt-12 grid items-start gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {POUR_TOI.map(({ titre, texte }, i) => (
          <NoteEpinglee key={titre} as="li" fond={papiers[i].fond} encre={papiers[i].encre} rang={i} className="px-6">
            <p className="font-display text-[1.25rem] leading-tight font-semibold">{titre}</p>
            <p className="mt-2 opacity-80">{texte}</p>
          </NoteEpinglee>
        ))}
      </ul>
      <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Link to="/questions" className="btn btn-indigo">
          <MessageCircleHeart size={18} aria-hidden="true" />
          Demander conseil à un·e pro
        </Link>
        <Link to="/outils?besoin=apaiser" className="lien inline-flex min-h-11 items-center gap-1.5">
          Des outils pour souffler
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
