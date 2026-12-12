import { ArrowRight, LifeBuoy } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import ChoixMeteo from '../../components/parcours/ChoixMeteo.jsx';
import MonTissu from '../../components/illustrations/MonTissu.jsx';
import { useUrgence } from '../../components/urgence/UrgenceContext.jsx';
import InviteSynchro from '../../components/compte/InviteSynchro.jsx';
import { meteoLocale, noterMeteo } from '../../lib/local.js';
import { ACCUEILS, HUMEURS } from '../../lib/meteo.js';
import { themeDe } from '../../lib/themes.js';
import { lienOutil, RESPIRER_CALME } from '../../lib/outils.js';

// Un geste concret proposé pour chaque météo.
const GESTES = {
  rayonnant: { titre: 'Note trois choses qui t’ont fait du bien', to: lienOutil('journal', 'gratitude') },
  serein: { titre: 'Garde une trace de ce moment', to: lienOutil('journal', 'gratitude') },
  mitige: { titre: 'Mettre des mots sur ce que tu ressens', to: lienOutil('journal', 'emotions') },
  fatigue: { titre: 'Respirer doucement, 2 minutes', to: RESPIRER_CALME },
  anxieux: { titre: 'Respirer pour te calmer, 2 minutes', to: RESPIRER_CALME },
  perdu: { titre: 'Retrouver ce qui compte pour toi', to: '/exercices/valeurs' },
  triste: { titre: 'Écrire ce qui pèse, pour toi seul·e', to: lienOutil('journal', 'emotions') },
  colere: { titre: 'Faire redescendre la colère, 2 minutes', to: lienOutil('respirer', 'colere') },
  sansEspoir: { titre: 'Respirer, juste maintenant', to: RESPIRER_CALME },
};

const NOMS_THEMES = {
  anxiete: 'Anxiété & stress',
  sommeil: 'Sommeil',
  confiance: 'Confiance en soi',
  relations: 'Relations',
  deuil: 'Deuil & perte',
  emotions: 'Émotions',
  concentration: 'Concentration',
  identite: 'Identité',
};

// Section « Quel temps fait-il à l'intérieur ? » : un geste, une réponse adaptée, un carré de tissu.
export default function MeteoDuJour() {
  const [choix, setChoix] = useState(null);
  const entrees = meteoLocale.utiliser();
  const { ouvrirUrgence } = useUrgence();
  const humeur = HUMEURS.find((h) => h.id === choix);

  // Affiche la réponse et ajoute le carré du jour au tissu (gardé sur ce téléphone, sans compte obligatoire).
  function choisir(id) {
    setChoix(id);
    noterMeteo({ humeur: id });
  }

  return (
    <section className="conteneur section" aria-labelledby="meteo-titre">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
        <div>
          <h2 id="meteo-titre" className="titre-section max-w-[17ch]">
            Et toi, quel temps fait‑il à l’intérieur&nbsp;?
          </h2>
          <p className="intro-section mt-3">Chaque jour noté tisse un carré de ton tissu.</p>
        </div>
        {entrees.length > 0 && (
          <div className="w-full max-w-[400px]">
            <MonTissu entrees={entrees} jours={28} colonnes={14} taille={26} className="w-full" />
            <Link to="/mon-espace" className="lien mt-2 inline-flex min-h-10 items-center gap-1.5 text-[0.95rem]">
              Voir tout mon tissu
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      <ChoixMeteo taille="normale" valeur={choix} onChoisir={choisir} className="mt-9 sm:mt-11" />

      {humeur && (
        <div key={humeur.id} className="mt-10 grid animate-lever gap-x-16 gap-y-6 lg:grid-cols-[1.15fr_1fr] lg:items-start" aria-live="polite">
          <p className="max-w-[26ch] font-display text-[clamp(1.5rem,2.5vw,2.1rem)] leading-[1.18] tracking-[-0.014em]">{ACCUEILS[humeur.id]}</p>
          <div>
            {humeur.fragile && (
              <div className="mb-5 rounded-(--radius-card) bg-clay-tint p-4">
                <p className="font-semibold">Si tu as des pensées qui te font peur, parle à quelqu’un maintenant.</p>
                <button type="button" onClick={ouvrirUrgence} className="btn btn-clay btn-sm mt-3">
                  <LifeBuoy size={16} aria-hidden="true" />
                  Trouver quelqu’un à qui parler
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to={GESTES[humeur.id].to} className="btn btn-indigo h-auto min-h-12 py-2.5 whitespace-normal">
                {GESTES[humeur.id].titre}
                <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link to={`/faire-le-point?humeur=${humeur.id}`} className="lien text-[0.98rem]">
                Faire le point, 2 min
              </Link>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.95rem] text-ink-soft">
              À lire
              {humeur.rubriques.map((slug) => {
                const t = themeDe(slug);
                return (
                  <Link key={slug} to={`/rubriques/${slug}`} className="inline-flex min-h-10 items-center gap-2 font-semibold text-ink underline decoration-line decoration-2 underline-offset-[5px] transition-colors hover:decoration-ink">
                    <span className="size-2.5 rounded-[2px]" style={{ background: t.accent === t.encre ? t.teinte : t.accent }} aria-hidden="true" />
                    {NOMS_THEMES[slug]}
                  </Link>
                );
              })}
            </p>
            <InviteSynchro quoi="Ta météo du jour est gardée sur ce téléphone." className="mt-3 text-[0.9rem]" />
          </div>
        </div>
      )}
    </section>
  );
}
