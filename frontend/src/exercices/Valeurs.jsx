import { ArrowDown, ArrowUp, Compass } from 'lucide-react';
import { useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { ListeReponses, NavEtapes, texteDepuis, TitreEtape } from './commun.jsx';
import { VALEURS, VALEURS_MAX, VALEURS_REFLEXION } from './data.js';

const ETAPES = ['choisir', 'classer', 'reflechir'];

// Classement final des valeurs, la première mise en avant comme « boussole ».
function Classement({ valeurs }) {
  return (
    <ol className="grid gap-2">
      {valeurs.map((v, i) => (
        <li key={v} className={`flex items-center gap-4 rounded-2xl p-4 ${i === 0 ? 'bg-indigo text-on-indigo' : 'bg-surface-2'}`}>
          <span className={`font-display text-[1.6rem] leading-none font-semibold ${i === 0 ? '' : 'text-ink-faint'}`} aria-hidden="true">
            {i + 1}
          </span>
          <span className="text-[1.1rem] font-semibold">{v}</span>
          {i === 0 && (
            <span className="ml-auto flex items-center gap-1.5 text-[0.9rem] font-semibold opacity-85">
              <Compass size={16} aria-hidden="true" />
              Ta boussole
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/*
 * Clarifier ses valeurs : choisir jusqu'à 5 valeurs, les classer, puis réfléchir à un petit pas.
 */
export default function Valeurs({ exercice, onTerminer }) {
  const [etape, setEtape] = useState(0);
  const [choisies, setChoisies] = useState([]);
  const [message, setMessage] = useState('');
  const [reflexions, setReflexions] = useState(() => VALEURS_REFLEXION.map(() => ''));

  // Ajoute ou retire une valeur ; prévient gentiment quand la limite est atteinte.
  function basculer(valeur) {
    if (choisies.includes(valeur)) {
      setChoisies((c) => c.filter((v) => v !== valeur));
      setMessage('');
    } else if (choisies.length < VALEURS_MAX) {
      setChoisies((c) => [...c, valeur]);
      setMessage('');
    } else {
      setMessage(`Tu as déjà ${VALEURS_MAX} valeurs. Retire-en une pour choisir « ${valeur} ».`);
    }
  }

  // Échange une valeur avec sa voisine (haut = -1, bas = +1).
  function deplacer(i, sens) {
    setChoisies((c) => {
      const j = i + sens;
      if (j < 0 || j >= c.length) return c;
      const copie = [...c];
      [copie[i], copie[j]] = [copie[j], copie[i]];
      return copie;
    });
  }

  // Avance d'une étape (protégé contre le double clic) ; à la fin, envoie le résumé.
  function suivant(depuis) {
    if (depuis === ETAPES.length - 1) {
      const elements = [
        { question: 'Mes valeurs, par ordre d’importance', reponse: choisies.map((v, i) => `${i + 1}. ${v}`).join('\n') },
        ...VALEURS_REFLEXION.map((q, i) => ({ question: q.question, reponse: reflexions[i] })),
      ];
      onTerminer({
        titre: `${choisies[0]} : voilà ta boussole.`,
        texte: 'Quand une décision est difficile, demande-toi laquelle de tes options ressemble le plus à ces valeurs. Elles peuvent changer avec le temps, et c’est normal.',
        details: (
          <div className="grid gap-5">
            <Classement valeurs={choisies} />
            <ListeReponses elements={elements.slice(1)} />
          </div>
        ),
        ecrit: { label: exercice.titre, contenu: texteDepuis(elements) },
      });
      return;
    }
    setEtape((e) => (e === depuis ? e + 1 : e));
  }

  return (
    <div className="grid gap-8">
      <BandeTissee total={ETAPES.length} courant={etape} className="max-w-[160px]" libelle="Étapes de l’exercice" />

      {etape === 0 && (
        <div className="grid animate-fondu gap-6">
          <TitreEtape cle={0} sousTitre={`Choisis jusqu’à ${VALEURS_MAX} valeurs qui comptent vraiment pour toi. Pas celles qu’on attend de toi : les tiennes.`}>
            Qu’est-ce qui compte pour toi&nbsp;?
          </TitreEtape>
          <div className="flex flex-wrap gap-2">
            {VALEURS.map((v) => {
              const rang = choisies.indexOf(v);
              return (
                <button key={v} type="button" aria-pressed={rang >= 0} className="puce" onClick={() => basculer(v)}>
                  {rang >= 0 && (
                    <span className="flex size-6 items-center justify-center rounded-full bg-gold text-[0.8rem] font-semibold text-indigo-deep" aria-hidden="true">
                      {rang + 1}
                    </span>
                  )}
                  {v}
                </button>
              );
            })}
          </div>
          <p className="min-h-6 text-ink-soft" aria-live="polite">
            {message || `${choisies.length} sur ${VALEURS_MAX} choisie${choisies.length > 1 ? 's' : ''}`}
          </p>
        </div>
      )}

      {etape === 1 && (
        <div className="grid animate-fondu gap-6">
          <TitreEtape cle={1} sousTitre="Monte en haut celle qui compte le plus. Pas besoin d’être sûr·e : c’est ton classement d’aujourd’hui.">
            Range-les par importance.
          </TitreEtape>
          <ol className="grid max-w-[560px] gap-2">
            {choisies.map((v, i) => (
              <li key={v} className={`flex items-center gap-3 rounded-2xl p-3 pl-5 ${i === 0 ? 'bg-indigo text-on-indigo' : 'bg-surface ring-1 ring-line'}`}>
                <span className="w-6 font-display text-[1.4rem] font-semibold" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="grow text-[1.08rem] font-semibold">{v}</span>
                <button type="button" className={`btn-icone ${i === 0 ? 'text-on-indigo hover:bg-white/15' : ''}`} onClick={() => deplacer(i, -1)} disabled={i === 0} aria-label={`Monter ${v}`}>
                  <ArrowUp size={19} aria-hidden="true" className={i === 0 ? 'opacity-40' : ''} />
                </button>
                <button
                  type="button"
                  className={`btn-icone ${i === 0 ? 'text-on-indigo hover:bg-white/15' : ''}`}
                  onClick={() => deplacer(i, 1)}
                  disabled={i === choisies.length - 1}
                  aria-label={`Descendre ${v}`}
                >
                  <ArrowDown size={19} aria-hidden="true" className={i === choisies.length - 1 ? 'opacity-40' : ''} />
                </button>
              </li>
            ))}
          </ol>
          <p className="sr-only" aria-live="polite">
            {`Ordre actuel : ${choisies.join(', ')}`}
          </p>
        </div>
      )}

      {etape === 2 && (
        <div className="grid animate-fondu gap-6">
          <TitreEtape cle={2} sousTitre="Deux questions, facultatives. Un petit pas suffit.">
            Et concrètement&nbsp;?
          </TitreEtape>
          {VALEURS_REFLEXION.map((q, i) => (
            <label key={q.question} className="champ">
              <span className="text-[1.05rem]">{q.question.replace('ta valeur n°1', `« ${choisies[0]} »`)}</span>
              <textarea
                className="saisie min-h-[120px] resize-y text-[1.05rem]"
                value={reflexions[i]}
                maxLength={2000}
                placeholder={q.indication}
                onChange={(e) => setReflexions((r) => r.map((v, j) => (j === i ? e.target.value : v)))}
              />
            </label>
          ))}
        </div>
      )}

      <NavEtapes
        onPrecedent={etape > 0 ? () => setEtape((e) => Math.max(0, e - 1)) : undefined}
        onSuivant={() => suivant(etape)}
        suivantDesactive={choisies.length === 0}
        libelleSuivant={etape === 0 ? 'Les classer' : etape === 1 ? 'Continuer' : 'Voir ma boussole'}
      />
    </div>
  );
}
