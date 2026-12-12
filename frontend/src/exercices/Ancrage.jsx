import { Coffee, Ear, Eye, Flower2, Hand } from 'lucide-react';
import { useState } from 'react';
import BandeTissee from '../components/parcours/BandeTissee.jsx';
import { ListeReponses, NavEtapes, texteDepuis, TitreEtape } from './commun.jsx';
import { ANCRAGE_ETAPES } from './data.js';

const ICONES = {
  voir: Eye,
  toucher: Hand,
  entendre: Ear,
  sentir: Flower2,
  gouter: Coffee,
};

/*
 * Ancrage sensoriel 5-4-3-2-1 : un sens par écran, un champ par élément à nommer.
 * Tout est facultatif ; à la fin, la personne choisit de garder ses notes dans Mes écrits.
 */
export default function Ancrage({ exercice, onTerminer }) {
  const [etape, setEtape] = useState(0);
  const [reponses, setReponses] = useState(() => ANCRAGE_ETAPES.map((s) => Array(s.n).fill('')));

  // Modifie un champ de l'étape courante.
  function saisir(i, valeur) {
    setReponses((r) => r.map((liste, e) => (e === etape ? liste.map((v, j) => (j === i ? valeur : v)) : liste)));
  }

  // Avance d'une étape (protégé contre le double clic), ou termine.
  function suivant(depuis) {
    if (depuis === ANCRAGE_ETAPES.length - 1) {
      const elements = ANCRAGE_ETAPES.map((s, e) => ({
        question: `${s.n} ${s.label}`,
        reponse: reponses[e].filter((v) => v.trim()).join(', '),
      })).filter((el) => el.reponse);
      onTerminer({
        titre: 'Te voilà ici, maintenant.',
        texte: 'Tu as ramené ton attention dans le moment présent, sens après sens. Tu peux refaire cet exercice dès que l’angoisse monte, même sans rien écrire.',
        details: elements.length ? <ListeReponses elements={elements} /> : null,
        ecrit: elements.length ? { label: exercice.titre, contenu: texteDepuis(elements) } : null,
      });
      return;
    }
    setEtape((e) => (e === depuis ? e + 1 : e));
  }

  const s = ANCRAGE_ETAPES[etape];
  const Icone = ICONES[s.icone] ?? Eye;
  return (
    <div className="grid gap-8">
      <BandeTissee total={ANCRAGE_ETAPES.length} courant={etape} className="max-w-[260px]" libelle="Sens parcourus" />

      <div key={etape} className="grid animate-fondu gap-8 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-12">
        <div className="flex items-center gap-4 sm:flex-col sm:items-start">
          <span className="font-display text-[clamp(5.5rem,16vw,9rem)] leading-[0.85] font-semibold text-indigo" aria-hidden="true">
            {s.n}
          </span>
          <Icone size={34} strokeWidth={1.5} className="text-ink-soft" aria-hidden="true" />
        </div>

        <div className="grid gap-6">
          <TitreEtape cle={etape} sousTitre={s.instruction}>
            {s.n} {s.label}
          </TitreEtape>
          <ol className="grid max-w-[560px] gap-2.5">
            {reponses[etape].map((v, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="w-6 shrink-0 text-right font-display font-semibold text-ink-faint" aria-hidden="true">
                  {i + 1}
                </span>
                <input
                  type="text"
                  className="saisie"
                  value={v}
                  maxLength={120}
                  onChange={(e) => saisir(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.closest('li')?.nextElementSibling?.querySelector('input')?.focus();
                  }}
                  aria-label={`${s.label}, élément ${i + 1} sur ${s.n} (facultatif)`}
                  placeholder={i === 0 ? 'Écris ce que tu remarques…' : ''}
                />
              </li>
            ))}
          </ol>
          <p className="text-[0.95rem] text-ink-soft">Tu peux aussi juste le dire dans ta tête. Écrire est facultatif.</p>
        </div>
      </div>

      <NavEtapes onPrecedent={etape > 0 ? () => setEtape((e) => Math.max(0, e - 1)) : undefined} onSuivant={() => suivant(etape)} libelleSuivant={etape === ANCRAGE_ETAPES.length - 1 ? 'J’ai terminé' : 'Sens suivant'} />
    </div>
  );
}
