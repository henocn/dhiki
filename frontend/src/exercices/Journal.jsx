import { Lock } from 'lucide-react';
import { useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { ListeReponses, NavEtapes, texteDepuis, TitreEtape } from './commun.jsx';
import { typo } from '../lib/utils.js';

/*
 * Journal guidé (gratitude, émotions, relations) : une question par écran (config.questions).
 * Rien n'est enregistré sans le geste de la personne, à la fin.
 */
export default function Journal({ exercice, selecteur, onTerminer }) {
  const questions = exercice.config?.questions ?? [];
  const [etape, setEtape] = useState(0);
  const [reponses, setReponses] = useState(() => questions.map(() => ''));

  // Passe à la question suivante (protégé contre le double clic) ; à la dernière, termine.
  function suivant(depuis) {
    if (depuis === questions.length - 1) {
      const elements = questions.map((q, i) => ({ question: q.question, reponse: reponses[i] }));
      const nbEcrites = reponses.filter((r) => r.trim()).length;
      onTerminer({
        titre: 'Tu as pris le temps de te lire.',
        texte: nbEcrites
          ? 'Mettre des mots sur ce qu’on vit, c’est déjà commencer à y voir plus clair. Prends un instant pour remarquer comment tu te sens maintenant.'
          : 'Même sans rien écrire, tu t’es posé ces questions. C’est déjà un vrai geste pour toi.',
        details: <ListeReponses elements={elements} />,
        ecrit: nbEcrites ? { label: exercice.config?.titre ?? exercice.titre, contenu: texteDepuis(elements) } : null,
      });
      return;
    }
    setEtape((e) => (e === depuis ? e + 1 : e));
  }

  if (!questions.length) return <p className="text-ink-soft">Ce journal n’a pas encore de questions.</p>;

  const q = questions[etape];
  const idChamp = `journal-${etape}`;
  // Le thème se choisit avant d'écrire : ensuite on ne le change plus, pour ne rien perdre.
  const vierge = etape === 0 && reponses.every((r) => !r.trim());
  return (
    <div className="grid gap-8">
      {selecteur && vierge && <div className="[&>div]:justify-start">{selecteur}</div>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <BandeTissee total={questions.length} courant={etape} className="w-full max-w-[220px]" libelle="Questions du journal" />
        <p className="text-[0.95rem] font-semibold text-ink-soft">
          Question {etape + 1} sur {questions.length}
        </p>
      </div>

      <div key={etape} className="grid animate-fondu gap-6">
        <TitreEtape cle={etape}>
          <label htmlFor={idChamp}>{typo(q.question)}</label>
        </TitreEtape>
        <textarea
          id={idChamp}
          className="saisie min-h-[38vh] resize-y rounded-(--radius-card) p-5 text-[1.15rem] leading-[1.7] sm:p-7"
          value={reponses[etape]}
          maxLength={4000}
          placeholder={q.indication}
          onChange={(e) => setReponses((r) => r.map((v, i) => (i === etape ? e.target.value : v)))}
        />
        <p className="flex items-center gap-2 text-[0.92rem] text-ink-soft">
          <Lock size={15} aria-hidden="true" />
          Rien n’est gardé sans ton accord. Tu peux laisser vide.
        </p>
      </div>

      <NavEtapes
        onPrecedent={etape > 0 ? () => setEtape((e) => Math.max(0, e - 1)) : undefined}
        onSuivant={() => suivant(etape)}
        libelleSuivant={etape === questions.length - 1 ? 'J’ai terminé' : 'Question suivante'}
      />
    </div>
  );
}
