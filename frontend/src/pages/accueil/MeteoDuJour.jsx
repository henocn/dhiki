import { ArrowRight, LifeBuoy, PenLine, Sparkles, Wind } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import MeteoIcone from '../../components/illustrations/Meteo.jsx';
import MonTissu from '../../components/illustrations/MonTissu.jsx';
import { useUrgence } from '../../components/urgence/UrgenceContext.jsx';
import { exigerCompte, useCompte } from '../../lib/compte.js';
import { meteoLocale, noterMeteo } from '../../lib/local.js';
import { ACCUEILS, HUMEURS } from '../../lib/meteo.js';
import { themeDe } from '../../lib/themes.js';
import { lienOutil, RESPIRER_CALME } from '../../lib/outils.js';

// Un geste concret proposé pour chaque météo.
const GESTES = {
  rayonnant: { titre: 'Note trois choses qui t’ont fait du bien', to: lienOutil('journal', 'gratitude'), icone: PenLine },
  serein: { titre: 'Garde une trace de ce moment', to: lienOutil('journal', 'gratitude'), icone: PenLine },
  mitige: { titre: 'Mettre des mots sur ce que tu ressens', to: lienOutil('journal', 'emotions'), icone: PenLine },
  fatigue: { titre: 'Respirer doucement, 2 minutes', to: RESPIRER_CALME, icone: Wind },
  anxieux: { titre: 'Respirer pour te calmer, 2 minutes', to: RESPIRER_CALME, icone: Wind },
  perdu: { titre: 'Retrouver ce qui compte pour toi', to: '/exercices/valeurs', icone: Sparkles },
  triste: { titre: 'Écrire ce qui pèse, pour toi seul·e', to: lienOutil('journal', 'emotions'), icone: PenLine },
  colere: { titre: 'Faire redescendre la colère, 2 minutes', to: lienOutil('respirer', 'colere'), icone: Wind },
  sansEspoir: { titre: 'Respirer, juste maintenant', to: RESPIRER_CALME, icone: Wind },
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
  const { compte } = useCompte();
  const entrees = meteoLocale.utiliser();
  const { ouvrirUrgence } = useUrgence();
  const humeur = HUMEURS.find((h) => h.id === choix);

  // Affiche la réponse ; avec un compte, ajoute aussi le carré du jour au tissu.
  function choisir(id) {
    setChoix(id);
    if (compte) noterMeteo({ humeur: id });
  }

  return (
    <section className="conteneur py-20 sm:py-28" aria-labelledby="meteo-titre">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h2 id="meteo-titre" className="titre-section">
            Et toi, quel temps fait-il à l’intérieur&nbsp;?
          </h2>
          <p className="intro-section mt-4">Un geste suffit. Chaque jour noté tisse un carré de ton tissu.</p>
          {compte && entrees.length > 0 && (
            <div className="mt-8 max-w-[460px]">
              <MonTissu entrees={entrees} jours={28} colonnes={14} taille={26} className="w-full" />
              <Link to="/mon-espace" className="lien mt-3 inline-flex items-center gap-1.5 text-[0.95rem]">
                Voir tout mon tissu
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        <div>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Ta météo intérieure">
            {HUMEURS.map((h) => (
              <button
                key={h.id}
                type="button"
                role="radio"
                aria-checked={choix === h.id}
                onClick={() => choisir(h.id)}
                className={`flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition-[transform,border-color,background-color] duration-200 active:scale-[0.96] ${
                  choix === h.id ? 'border-ink bg-surface shadow-soft' : 'border-line bg-surface hover:border-ink-soft'
                }`}
              >
                <MeteoIcone icone={h.icone} couleur={h.couleur} taille={38} />
                <span className="text-[0.95rem] leading-tight font-semibold">{h.libelle}</span>
              </button>
            ))}
          </div>

          {humeur && (
            <div key={humeur.id} className="mt-5 animate-lever rounded-(--radius-panel) bg-surface p-6 shadow-soft ring-1 ring-line sm:p-7" aria-live="polite">
              <p className="font-display text-[1.3rem] leading-snug font-bold">{ACCUEILS[humeur.id]}</p>
              {humeur.fragile && (
                <div className="mt-5 rounded-2xl bg-clay-tint p-4">
                  <p className="font-semibold">Si tu as des pensées qui te font peur, parle à quelqu’un maintenant.</p>
                  <button type="button" onClick={ouvrirUrgence} className="btn btn-clay btn-sm mt-3">
                    <LifeBuoy size={16} aria-hidden="true" />
                    Trouver quelqu’un à qui parler
                  </button>
                </div>
              )}
              <Link to={GESTES[humeur.id].to} className="group mt-5 flex items-center gap-4 rounded-2xl bg-surface-2 p-4 transition-colors hover:bg-indigo-tint">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo text-on-indigo">
                  {(() => {
                    const Icone = GESTES[humeur.id].icone;
                    return <Icone size={20} aria-hidden="true" />;
                  })()}
                </span>
                <span className="grow font-semibold">{GESTES[humeur.id].titre}</span>
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              {!compte && (
                <p className="mt-4 text-[0.95rem] text-ink-soft">
                  <button type="button" className="lien" onClick={() => exigerCompte('Pour garder ta météo et tisser ton tissu jour après jour.', () => noterMeteo({ humeur: humeur.id }))}>
                    Crée ton compte
                  </button>{' '}
                  pour garder ta météo jour après jour.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {humeur.rubriques.map((slug) => {
                  const t = themeDe(slug);
                  return (
                    <Link key={slug} to={`/rubriques/${slug}`} className="etiquette min-h-10 px-4 text-[0.92rem] transition-transform hover:-translate-y-0.5" style={{ background: t.teinte, color: t.encre }}>
                      {NOMS_THEMES[slug]}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
