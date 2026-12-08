import { ArrowRight, Check, CircleSlash, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { melanger } from '../lib/utils.js';
import { TitreEtape } from './commun.jsx';
import { ECOUTE_CLES, ECOUTE_SCENARIOS, LIMITES_CLES, LIMITES_SCENARIOS } from './data.js';

const PAR_SESSION = 3;

// Ce qu'il faut retenir, en fin de session.
function Cles({ cles }) {
  return (
    <ul className="grid divide-y divide-line border-y border-line">
      {cles.map((c) => (
        <li key={c.texte} className="flex items-start gap-3 py-3.5">
          {c.ok ? <Check size={18} className="mt-1 shrink-0 text-palm" aria-hidden="true" /> : <CircleSlash size={17} className="mt-1 shrink-0 text-ink-faint" aria-hidden="true" />}
          <span>
            <span className="sr-only">{c.ok ? 'À faire : ' : 'À éviter : '}</span>
            {c.texte}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Phrase bienveillante pour présenter le score (jamais de note sèche).
function phraseScore(bons, total) {
  if (bons === total) return `Tu as repéré la réponse qui aide dans les ${total} situations. Tu as l’oreille.`;
  if (bons === 0) return 'Ces situations sont vraiment piégeuses, et c’est justement pour ça qu’on s’entraîne. Les explications sont là pour ça.';
  return `Tu as repéré la réponse qui aide dans ${bons} situation${bons > 1 ? 's' : ''} sur ${total}. Chaque essai t’entraîne, c’est tout l’intérêt.`;
}

/*
 * Mises en situation à choix : 3 scénarios tirés au hasard, retour expliqué après chaque choix,
 * score présenté avec douceur à la fin.
 */
function Quiz({ exercice, scenarios, cles, onTerminer }) {
  const [tirage] = useState(() => melanger(scenarios).slice(0, PAR_SESSION));
  const [index, setIndex] = useState(0);
  const [choix, setChoix] = useState(null);
  const [bons, setBons] = useState(0);

  // Retient le choix (une seule fois par situation).
  function choisir(i) {
    if (choix !== null) return;
    setChoix(i);
    if (tirage[index].choix[i].ok) setBons((b) => b + 1);
  }

  // Passe à la situation suivante (protégé contre le double clic), ou termine.
  function suivant(depuis) {
    if (depuis === tirage.length - 1) {
      onTerminer({
        titre: 'Bien joué, tu t’es entraîné·e.',
        texte: phraseScore(bons, tirage.length),
        details: (
          <div className="grid gap-3">
            <p className="font-semibold">À retenir</p>
            <Cles cles={cles} />
          </div>
        ),
      });
      return;
    }
    setIndex((i) => (i === depuis ? i + 1 : i));
    setChoix(null);
  }

  const s = tirage[index];
  const bonne = s.choix.find((c) => c.ok);
  const revele = choix !== null;
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <BandeTissee total={tirage.length} courant={index + (revele ? 1 : 0)} className="max-w-[160px]" libelle="Situations" />
        <p className="text-[0.95rem] font-semibold text-ink-soft">
          {exercice.titre} · situation {index + 1} sur {tirage.length}
        </p>
      </div>

      <div key={index} className="grid animate-fondu gap-6">
        {s.message.trim().startsWith('«') ? (
          <>
            <TitreEtape cle={index}>{s.contexte}</TitreEtape>
            <blockquote className="border-l-4 border-gold pl-5 font-quote text-[clamp(1.5rem,3.4vw,2.1rem)] leading-[1.25] sm:pl-7">{s.message}</blockquote>
          </>
        ) : (
          <>
            <p className="rounded-(--radius-card) border-l-4 border-gold bg-surface p-5 text-[1.15rem] leading-relaxed ring-1 ring-line sm:p-6">{s.contexte}</p>
            <TitreEtape cle={index}>{s.message}</TitreEtape>
          </>
        )}
      </div>

      <div className="grid gap-3" role="group" aria-label="Ta réponse">
        {s.choix.map((c, i) => {
          const choisie = choix === i;
          const style = !revele
            ? 'bg-surface ring-1 ring-line hover:ring-ink-soft cursor-pointer'
            : c.ok
              ? 'bg-palm-tint ring-2 ring-palm'
              : choisie
                ? 'bg-surface-2 ring-2 ring-ink-soft'
                : 'bg-surface ring-1 ring-line opacity-55';
          return (
            <button
              key={i}
              type="button"
              onClick={() => choisir(i)}
              aria-disabled={revele}
              className={`grid gap-2 rounded-(--radius-card) p-5 text-left transition-[box-shadow,opacity,background-color] duration-200 ${style}`}
            >
              <span className="text-[1.08rem] font-medium">{c.texte}</span>
              {revele && (c.ok || choisie) && (
                <span className={`flex items-start gap-2 text-[0.98rem] ${c.ok ? 'font-semibold text-palm' : 'text-ink-soft'}`}>
                  {c.ok ? <Check size={18} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CircleSlash size={17} className="mt-0.5 shrink-0" aria-hidden="true" />}
                  {c.ok ? (choisie ? 'C’est la réponse qui aide le plus.' : 'La réponse qui aide le plus.') : c.pourquoi}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        {revele && (
          <div className="grid animate-fondu gap-5">
            <p className="flex items-start gap-3 rounded-2xl bg-gold-tint p-5">
              <Lightbulb size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Pourquoi ça aide. </strong>
                {bonne.pourquoi}
              </span>
            </p>
            <button type="button" className="btn btn-indigo w-fit sm:ml-auto" onClick={() => suivant(index)}>
              {index === tirage.length - 1 ? 'Voir le bilan' : 'Situation suivante'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Outil « L'écoute active ».
export function EcouteActive(props) {
  return <Quiz {...props} scenarios={ECOUTE_SCENARIOS} cles={ECOUTE_CLES} />;
}

// Outil « Poser des limites ».
export function PoserLimites(props) {
  return <Quiz {...props} scenarios={LIMITES_SCENARIOS} cles={LIMITES_CLES} />;
}
