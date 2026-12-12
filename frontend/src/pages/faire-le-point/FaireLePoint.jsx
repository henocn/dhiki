import { ArrowLeft, ArrowRight, Info, LifeBuoy, Lock, PenLine, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import InviteSynchro from '../../components/compte/InviteSynchro.jsx';
import MeteoIcone from '../../components/illustrations/Meteo.jsx';
import MonTissu from '../../components/illustrations/MonTissu.jsx';
import BandeTissee from '../../components/parcours/BandeTissee.jsx';
import CarreTisse from '../../components/parcours/CarreTisse.jsx';
import ChoixMeteo from '../../components/parcours/ChoixMeteo.jsx';
import { BlocEcrit } from '../../components/parcours/FinExercice.jsx';
import { CarteOutil, CarteTheme } from '../../components/ui.jsx';
import { useUrgence } from '../../components/urgence/UrgenceContext.jsx';
import { useApi } from '../../lib/api.js';
import { meteoLocale, noterMeteo } from '../../lib/local.js';
import { humeurDe } from '../../lib/meteo.js';
import { accuseIntensite, ACCUSES, CONTEXTES, ETAPES, HUMEURS_LOURDES, MESSAGES, motIntensite, OUTIL_SUGGERE, REPONSES_AIDE } from './data.js';
import { lienOutil } from '../../lib/outils.js';

const INITIAL = {
  humeur: null,
  intensite: 5,
  contextes: [],
  aide: null,
  texte: '',
};
const BILAN = ETAPES.length + 1;
const PAUSE_ENTRE_ETAPES = 450;

// Titre d'écran : reçoit le focus à chaque étape (lecteurs d'écran, clavier).
function Titre({ children, etape, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [etape]);
  return (
    <h1 ref={ref} tabIndex={-1} className={`titre-page outline-none ${className}`}>
      {children}
    </h1>
  );
}

// Petite phrase qui rebondit sur la réponse précédente.
function Accuse({ children, humeur }) {
  if (!children) return null;
  return (
    <p className="mb-5 flex max-w-[60ch] items-start gap-3 text-[1.1rem] leading-relaxed text-ink-soft">
      {humeur && (
        <span className="mt-0.5 inline-flex shrink-0 rounded-full nuit:bg-ink/90 nuit:p-0.5">
          <MeteoIcone icone={humeur.icone} couleur={humeur.couleur} taille={30} />
        </span>
      )}
      <span>{children}</span>
    </p>
  );
}

// Bouton principal « Continuer ».
function Continuer({ onClick, children = 'Continuer' }) {
  return (
    <button type="button" className="btn btn-indigo min-w-[180px] text-[1.05rem]" onClick={onClick}>
      {children}
      <ArrowRight size={18} aria-hidden="true" />
    </button>
  );
}

/*
 * « Faire le point » : 4 questions (météo, intensité, ce qui pèse, en parler), puis un bilan.
 * On arrive directement sur la première question : pas d'écran d'introduction, un clic de moins.
 * Rien n'est gardé : la météo n'est ajoutée au tissu (sur ce téléphone) que si la personne le demande.
 * Raccourci : `?humeur=<id>` (depuis la météo de l'accueil) reprend la météo déjà choisie
 * et ouvre directement la question suivante.
 */
export default function FaireLePoint() {
  const [params] = useSearchParams();
  const humeurDepart = humeurDe(params.get('humeur'))?.id ?? null;
  const navigate = useNavigate();
  const [etape, setEtape] = useState(() => (humeurDepart ? 2 : 1));
  const [rep, setRep] = useState(() => (humeurDepart ? { ...INITIAL, humeur: humeurDepart } : INITIAL));
  const minuteur = useRef(null);
  const derniere = useRef(0);
  const humeur = humeurDe(rep.humeur);

  useEffect(() => () => clearTimeout(minuteur.current), []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [etape]);

  // Change d'étape une seule fois : ignore un second clic rapide (double clic) sur le bouton suivant.
  const aller = useCallback((depuis, vers) => {
    const maintenant = Date.now();
    if (maintenant - derniere.current < PAUSE_ENTRE_ETAPES) return;
    setEtape((e) => {
      if (e !== depuis) return e;
      derniere.current = maintenant;
      return vers;
    });
  }, []);

  // Met à jour une réponse.
  const maj = (champ, valeur) => setRep((r) => ({ ...r, [champ]: valeur }));

  // Choisit l'humeur puis avance tout seul, après un court instant pour voir son choix.
  function choisirHumeur(id) {
    maj('humeur', id);
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => aller(1, 2), 380);
  }

  // Ajoute ou retire un contexte (« Je ne sais pas » est exclusif).
  function basculerContexte(id) {
    setRep((r) => {
      if (r.contextes.includes(id)) return { ...r, contextes: r.contextes.filter((c) => c !== id) };
      if (id === 'inconnu') return { ...r, contextes: ['inconnu'] };
      return {
        ...r,
        contextes: [...r.contextes.filter((c) => c !== 'inconnu'), id],
      };
    });
  }

  // Recommence le parcours depuis le début.
  function recommencer() {
    clearTimeout(minuteur.current);
    derniere.current = 0;
    setRep(INITIAL);
    setEtape(1);
  }

  // Revient à l'étape précédente ; depuis la première question, quitte le parcours.
  function precedent() {
    clearTimeout(minuteur.current);
    derniere.current = 0;
    if (etape > 1) return setEtape(etape - 1);
    if (window.history.state?.idx > 0) return navigate(-1);
    return navigate('/');
  }

  const halo = humeur ? `radial-gradient(60% 50% at 80% 0%, color-mix(in srgb, ${humeur.couleur} 22%, transparent), transparent 70%)` : undefined;

  return (
    <div className="relative min-h-[calc(100dvh-var(--hauteur-entete))] overflow-hidden bg-paper pb-14 lg:pb-20">
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ background: halo, opacity: halo ? 1 : 0 }} aria-hidden="true" />

      <div className={`conteneur relative ${etape === BILAN ? 'max-w-[980px]' : 'max-w-[760px]'}`}>
        {etape < BILAN && (
          <div className="flex items-center gap-4 pt-3 pb-6 sm:pt-6 sm:pb-10">
            <button type="button" onClick={precedent} className="btn-icone shrink-0" aria-label={etape > 1 ? 'Revenir à l’étape précédente' : 'Quitter Faire le point'}>
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
            <BandeTissee total={ETAPES.length} courant={etape - 1} couleur={humeur?.couleur} className="w-full max-w-[200px]" libelle="Avancement du parcours" />
            <p className="ml-auto text-[0.95rem] font-semibold whitespace-nowrap text-ink-soft">
              <span className="hidden sm:inline">{ETAPES[etape - 1]} · </span>
              {etape} sur {ETAPES.length}
            </p>
          </div>
        )}

        {etape === 1 && (
          <section key="1" className="animate-fondu">
            <Titre etape={1} className="max-w-[18ch]">
              Quel temps fait‑il à l’intérieur, là, maintenant&nbsp;?
            </Titre>
            <p className="mt-3 mb-7 text-ink-soft">Quatre questions, environ 2 minutes. Rien n’est envoyé.</p>
            <ChoixMeteo taille="grande" valeur={rep.humeur} onChoisir={choisirHumeur} libelle="Comment te sens-tu ?" className="max-w-[720px]" />
            {rep.humeur && (
              <div className="mt-8">
                <Continuer onClick={() => aller(1, 2)} />
              </div>
            )}
          </section>
        )}

        {etape === 2 && humeur && (
          <section key="2" className="animate-fondu">
            <Accuse humeur={humeur}>{ACCUSES[humeur.id]}</Accuse>
            <Titre etape={2}>À quel point&nbsp;?</Titre>
            <Intensite valeur={rep.intensite} couleur={humeur.couleur} onChange={(v) => maj('intensite', v)} />
            <Continuer onClick={() => aller(2, 3)} />
          </section>
        )}

        {etape === 3 && (
          <section key="3" className="animate-fondu">
            <Accuse>{accuseIntensite(rep.intensite)}</Accuse>
            <Titre etape={3}>Qu’est-ce qui pèse le plus en ce moment&nbsp;?</Titre>
            <p className="mt-3 mb-7 text-ink-soft">Choisis tout ce qui te parle. Tu peux aussi passer.</p>
            <div className="mb-10 flex max-w-[720px] flex-wrap gap-2.5" role="group" aria-label="Ce qui pèse">
              {CONTEXTES.map((c) => (
                <button key={c.id} type="button" aria-pressed={rep.contextes.includes(c.id)} className="puce min-h-12 px-5 text-[1rem]" onClick={() => basculerContexte(c.id)}>
                  {c.libelle}
                </button>
              ))}
            </div>
            <Continuer onClick={() => aller(3, 4)}>{rep.contextes.length ? 'Continuer' : 'Passer'}</Continuer>
          </section>
        )}

        {etape === 4 && (
          <section key="4" className="animate-fondu">
            <Accuse>{rep.contextes.length && !rep.contextes.includes('inconnu') ? 'Ce sont des choses qui pèsent. C’est normal d’en être touché·e.' : 'Pas facile de savoir d’où ça vient, et c’est normal.'}</Accuse>
            <Titre etape={4}>Aimerais-tu en parler à quelqu’un&nbsp;?</Titre>
            <div className="mt-8 mb-10 flex flex-wrap gap-3" role="radiogroup" aria-label="Aimerais-tu en parler à quelqu’un ?">
              {REPONSES_AIDE.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={rep.aide === r.id} className="puce min-h-13 min-w-[130px] justify-center px-6 text-[1.05rem]" onClick={() => maj('aide', r.id)}>
                  {r.libelle}
                </button>
              ))}
            </div>
            <label className="champ mb-10 max-w-[640px]">
              <span className="text-[1.05rem]">Si tu veux, écris ce que tu as sur le cœur (facultatif)</span>
              <textarea className="saisie min-h-[140px] resize-y text-[1.05rem] leading-relaxed" value={rep.texte} maxLength={4000} onChange={(e) => maj('texte', e.target.value)} placeholder="Quelques mots suffisent…" />
              <span className="flex items-center gap-2 text-[0.92rem] font-normal text-ink-soft">
                <Lock size={15} aria-hidden="true" />
                Ce texte n’est envoyé à personne.
              </span>
            </label>
            <Continuer onClick={() => aller(4, BILAN)}>Voir mon bilan</Continuer>
          </section>
        )}

        {etape === BILAN && humeur && <Bilan rep={rep} humeur={humeur} onRecommencer={recommencer} onModifier={() => setEtape(4)} />}
      </div>
    </div>
  );
}

// Curseur d'intensité de 1 à 10 : grand chiffre, mot simple, curseur accessible.
function Intensite({ valeur, couleur, onChange }) {
  const pourcentage = `${((valeur - 1) / 9) * 100}%`;
  return (
    <div className="mt-8 mb-12 grid max-w-[620px] gap-6">
      <p className="flex items-end gap-4" aria-hidden="true">
        <span className="font-display text-[clamp(6rem,20vw,9.5rem)] leading-[0.8] tabular-nums">{valeur}</span>
        <span className="grid pb-2">
          <span className="text-[1.3rem] font-semibold">{motIntensite(valeur)}</span>
          <span className="text-ink-soft">sur 10</span>
        </span>
      </p>
      <input
        type="range"
        min={1}
        max={10}
        step={1}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Intensité, de 1 (légèrement) à 10 (énormément)"
        aria-valuetext={`${valeur} sur 10, ${motIntensite(valeur).toLowerCase()}`}
        className="h-12 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-surface [&::-moz-range-thumb]:bg-ink [&::-moz-range-track]:h-3 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-(image:--piste) [&::-webkit-slider-runnable-track]:h-3 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-(image:--piste) [&::-webkit-slider-thumb]:-mt-[10px] [&::-webkit-slider-thumb]:size-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-surface [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow-lift"
        style={{
          '--piste': `linear-gradient(to right, ${couleur} ${pourcentage}, var(--line) ${pourcentage})`,
        }}
      />
      <div className="flex justify-between text-[0.95rem] text-ink-soft">
        <span>Légèrement</span>
        <span>Énormément</span>
      </div>
    </div>
  );
}

// Bilan : message adapté, soutien si besoin, tissu, pistes, et toujours une suite.
function Bilan({ rep, humeur, onRecommencer, onModifier }) {
  const { ouvrirUrgence } = useUrgence();
  const { data: rubriques } = useApi('/rubriques');
  const { data: exercices } = useApi('/exercices');
  const entrees = meteoLocale.utiliser();
  const [tisse, setTisse] = useState(false);

  const niveau = rep.intensite <= 3 ? 0 : rep.intensite <= 6 ? 1 : 2;
  const lourd = humeur.fragile || (HUMEURS_LOURDES.includes(humeur.id) && rep.intensite >= 8);
  const soutien = lourd || rep.aide === 'oui' || rep.aide === 'sais';
  const contextes = CONTEXTES.filter((c) => rep.contextes.includes(c.id));
  const slugsThemes = [...new Set([...humeur.rubriques, ...contextes.flatMap((c) => c.rubriques)])].slice(0, 2);
  const themes = slugsThemes.map((s) => (rubriques ?? []).find((r) => r.slug === s)).filter(Boolean);
  const [slugOutil, choixOutil] = OUTIL_SUGGERE[humeur.id];
  const trouve = (exercices ?? []).find((e) => e.slug === slugOutil);
  const outil = trouve && { ...trouve, choix: choixOutil };
  const date = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  // Ajoute la météo du jour (avec intensité et contextes) au tissu, sans compte obligatoire.
  function tisser() {
    noterMeteo({
      humeur: humeur.id,
      intensite: rep.intensite,
      contextes: rep.contextes,
    });
    setTisse(true);
  }

  const ecrit = rep.texte.trim()
    ? {
        label: 'Faire le point',
        contenu: `Météo : ${humeur.libelle}, ${rep.intensite} sur 10${contextes.length ? `\nCe qui pèse : ${contextes.map((c) => c.libelle).join(', ')}` : ''}\n\n${rep.texte.trim()}`,
      }
    : null;

  return (
    <div className="grid gap-14 pt-8 sm:gap-20 sm:pt-14">
      <section className="grid animate-lever gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="grid content-start gap-6">
          <p className="flex items-center gap-3 font-semibold text-ink-soft">
            <span className="inline-flex rounded-full nuit:bg-ink/90 nuit:p-0.5">
              <MeteoIcone icone={humeur.icone} couleur={humeur.couleur} taille={36} />
            </span>
            Ton bilan du {date}
          </p>
          <Titre etape={BILAN}>
            Tu te sens {humeur.libelle.toLowerCase()}, {rep.intensite} sur 10.
          </Titre>
          <p className="max-w-[58ch] text-[1.2rem] leading-[1.7]">{MESSAGES[humeur.id][niveau]}</p>
          {contextes.length > 0 && !rep.contextes.includes('inconnu') && (
            <p className="flex flex-wrap items-center gap-2 text-ink-soft">
              Ce qui pèse&nbsp;:
              {contextes.map((c) => (
                <span key={c.id} className="etiquette bg-surface-2 text-ink">
                  {c.libelle}
                </span>
              ))}
            </p>
          )}
          <p className="flex items-start gap-2 text-[0.95rem] text-ink-soft">
            <Info size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            Ce bilan n’est pas un diagnostic. Il sert seulement à t’orienter.
          </p>
        </div>

        <aside className="grid content-start gap-5 self-start border-t border-line pt-7 lg:border-t-0 lg:border-l lg:pt-1 lg:pl-10" aria-labelledby="bilan-tissu">
          <h2 id="bilan-tissu" className="text-[1.6rem]">
            {tisse ? 'Ajouté à ton tissu.' : 'Garder une trace de ce jour ?'}
          </h2>
          <div className="flex items-center gap-5">
            {tisse ? (
              <CarreTisse humeur={humeur.id} taille={104} />
            ) : (
              <span className="flex size-[104px] shrink-0 items-center justify-center rounded-[14px] border-2 border-dashed border-line" aria-hidden="true">
                <span className="inline-flex rounded-full nuit:bg-ink/90 nuit:p-1">
                  <MeteoIcone icone={humeur.icone} couleur={humeur.couleur} taille={48} />
                </span>
              </span>
            )}
            <p className="text-ink-soft">{tisse ? 'Chaque jour noté devient un carré. Au fil des semaines, tu verras ta météo se dessiner.' : 'Ta météo devient un carré tissé, gardé sur ce téléphone.'}</p>
          </div>
          {tisse ? (
            <>
              <MonTissu entrees={entrees} jours={28} colonnes={14} taille={24} className="w-full" />
              <Link to="/mon-espace#tissu" className="btn btn-contour w-fit">
                Voir tout mon tissu
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <InviteSynchro />
            </>
          ) : (
            <button type="button" className="btn btn-gold w-fit" onClick={tisser}>
              <Sparkles size={18} aria-hidden="true" />
              Ajouter à mon tissu
            </button>
          )}
          <p className="sr-only" aria-live="polite">
            {tisse ? 'Ta météo a été ajoutée à ton tissu.' : ''}
          </p>
        </aside>
      </section>

      {soutien && (
        <section className="relative overflow-hidden rounded-(--radius-panel) bg-clay-tint p-7 text-ink sm:p-12" aria-labelledby="bilan-soutien">
          <div className="grid max-w-[720px] gap-4">
            <h2 id="bilan-soutien" className="titre-section">
              {lourd ? 'Tu n’as pas à porter ça seul·e.' : 'En parler, c’est une très bonne idée.'}
            </h2>
            <p className="text-[1.1rem] text-ink-soft">
              {lourd
                ? 'Ce que tu ressens est lourd. Un·e professionnel·le peut t’écouter, sans connaître ton nom. Et si tu te sens en danger, quelqu’un peut t’aider tout de suite.'
                : 'Un·e professionnel·le de l’équipe peut te répondre en privé, sans connaître ton nom. Sa réponse arrive dans Mon espace.'}
            </p>
            {/* Situation lourde : l'aide immédiate d'abord. Sinon : écrire à un·e pro d'abord. */}
            <div className="mt-3 flex flex-wrap gap-3">
              {[
                <button key="aide" type="button" className={`btn ${lourd ? 'btn-clay' : 'btn-contour'}`} onClick={ouvrirUrgence}>
                  <LifeBuoy size={18} aria-hidden="true" />
                  Urgence
                </button>,
                <Link key="pro" to="/questions?type=confidentielle" className={`btn ${lourd ? 'btn-contour' : 'btn-indigo'}`}>
                  <PenLine size={18} aria-hidden="true" />
                  Écrire à un·e pro
                </Link>,
              ][lourd ? 'slice' : 'reverse']()}
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-6" aria-labelledby="bilan-pistes">
        <h2 id="bilan-pistes" className="titre-section">
          Pour la suite.
        </h2>
        <div className="pagne grid grid-cols-2 overflow-hidden rounded-(--radius-panel) nuit:brightness-[0.9] lg:grid-cols-3">
          {outil ? (
            <CarteOutil exercice={outil} cousue className="col-span-2 lg:col-span-1" />
          ) : (
            <Link to={lienOutil(slugOutil, choixOutil)} className="col-span-2 flex min-h-[9.25rem] flex-col justify-end bg-surface-2 p-4 font-semibold sm:p-6 lg:col-span-1">
              Essayer l’outil conseillé
            </Link>
          )}
          {themes.map((r) => (
            <CarteTheme key={r.slug} rubrique={r} cousue />
          ))}
          {!rubriques && <div className="squelette min-h-[9.25rem] !rounded-none" />}
        </div>
      </section>

      {ecrit && (
        <section className="grid gap-4" aria-labelledby="bilan-ecrit">
          <h2 id="bilan-ecrit" className="text-[1.5rem]">
            Ce que tu as écrit
          </h2>
          <p className="max-w-[65ch] border-l-2 border-line pl-5 text-[1.05rem] whitespace-pre-line">{rep.texte.trim()}</p>
          <BlocEcrit ecrit={ecrit} />
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-8">
        <button type="button" className="btn btn-contour" onClick={onRecommencer}>
          <RotateCcw size={18} aria-hidden="true" />
          Refaire le point
        </button>
        <button type="button" className="btn btn-discret" onClick={onModifier}>
          <ArrowLeft size={18} aria-hidden="true" />
          Modifier mes réponses
        </button>
        <Link to="/mon-espace" className="btn btn-discret">
          Mon espace
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
