import { ArrowRight, LifeBuoy } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import MeteoIcone from '../../components/illustrations/Meteo.jsx';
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
      <div className="grid gap-7 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <h2 id="meteo-titre" className="titre-section">
            Et toi, quel temps fait‑il à l’intérieur&nbsp;?
          </h2>
          <p className="intro-section mt-3">Chaque jour noté tisse un carré de ton tissu.</p>
          {entrees.length > 0 && (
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
                className={`flex min-h-[92px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border p-2.5 text-center transition-[transform,border-color,background-color] duration-200 active:scale-[0.96] sm:min-h-[100px] ${
                  choix === h.id ? 'border-ink bg-surface shadow-soft' : 'border-line bg-surface hover:border-ink-soft'
                }`}
              >
                <MeteoIcone icone={h.icone} couleur={h.couleur} taille={34} />
                <span className="text-[0.92rem] leading-tight font-semibold">{h.libelle}</span>
              </button>
            ))}
          </div>

          {humeur && (
            <div key={humeur.id} className="mt-5 animate-lever rounded-(--radius-panel) bg-surface p-6 shadow-soft ring-1 ring-line sm:p-7" aria-live="polite">
              <p className="font-display text-[1.2rem] leading-snug font-semibold">{ACCUEILS[humeur.id]}</p>
              {humeur.fragile && (
                <div className="mt-5 rounded-2xl bg-clay-tint p-4">
                  <p className="font-semibold">Si tu as des pensées qui te font peur, parle à quelqu’un maintenant.</p>
                  <button type="button" onClick={ouvrirUrgence} className="btn btn-clay btn-sm mt-3">
                    <LifeBuoy size={16} aria-hidden="true" />
                    Trouver quelqu’un à qui parler
                  </button>
                </div>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Link to={GESTES[humeur.id].to} className="btn btn-indigo h-auto min-h-12 py-2.5 whitespace-normal">
                  {GESTES[humeur.id].titre}
                  <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
                </Link>
                <Link to={`/faire-le-point?humeur=${humeur.id}`} className="lien text-[0.98rem]">
                  Faire le point, 2 min
                </Link>
              </div>
              <InviteSynchro quoi="Ta météo du jour est gardée sur ce téléphone." className="mt-4 text-[0.9rem]" />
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
