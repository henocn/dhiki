import { ArrowLeft, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Motif } from '../components/illustrations/Tissage.jsx';
import { useToasts } from '../components/Toasts.jsx';
import { themeDe } from '../lib/themes.js';
import { exigerCompte } from '../lib/compte.js';
import { sauvegarderEcrit } from '../lib/ecrits.js';
import { TitreEtape } from './commun.jsx';
import { ECRITURE_PISTES } from './data.js';

// Compte les mots d'un texte.
function compterMots(texte) {
  const propre = texte.trim();
  return propre ? propre.split(/\s+/).length : 0;
}

/*
 * Écrire une lettre (deuil, perte) : une page à soi, des pistes pour commencer,
 * puis un petit rituel : garder la lettre dans Mes écrits, ou la laisser partir.
 */
export default function Ecriture({ exercice, onTerminer }) {
  const [destinataire, setDestinataire] = useState('');
  const [texte, setTexte] = useState('');
  const [etape, setEtape] = useState('ecrire');
  const [envol, setEnvol] = useState(false);
  const zone = useRef(null);
  const minuteur = useRef(null);
  const { notifier } = useToasts();
  const mots = compterMots(texte);
  const deuil = themeDe('deuil');

  useEffect(() => () => clearTimeout(minuteur.current), []);

  // Ajoute une piste d'écriture à la suite du texte et replace le curseur.
  function ajouterPiste(piste) {
    setTexte((t) => (t.trim() ? `${t.replace(/\s+$/, '')}\n\n${piste} ` : `${piste} `));
    requestAnimationFrame(() => {
      const el = zone.current;
      if (!el) return;
      el.focus();
      el.selectionStart = el.selectionEnd = el.value.length;
    });
  }

  // Contenu complet de la lettre, avec l'en-tête « Cher·e … » si un nom est donné.
  const lettre = `${destinataire.trim() ? `${destinataire.trim()},\n\n` : ''}${texte.trim()}`;

  // Garde la lettre dans Mes écrits (compte nécessaire) puis affiche la fin.
  function garder() {
    exigerCompte('Pour garder ta lettre et la relire quand tu veux.', () => {
      const ok = sauvegarderEcrit('Lettre', lettre);
      if (!ok) notifier('Impossible d’enregistrer. Tu peux l’exporter en PDF.', { erreur: true });
      onTerminer({
        titre: 'Ta lettre est à l’abri.',
        texte: 'Elle est gardée dans Mes écrits. Tu pourras la relire, la compléter dans une nouvelle lettre, ou l’effacer quand tu voudras.',
        ecrit: { label: 'Lettre', contenu: lettre, dejaGarde: ok },
      });
    });
  }

  // Laisse partir la lettre : elle s'envole et n'est enregistrée nulle part.
  function laisserPartir() {
    setEnvol(true);
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    minuteur.current = setTimeout(
      () =>
        onTerminer({
          titre: 'Tu l’as laissée partir.',
          texte: 'Ta lettre n’a été enregistrée nulle part. Ce que tu as écrit a compté, même s’il n’en reste pas de trace. Tu peux en écrire une autre quand tu en ressens le besoin.',
        }),
      reduit ? 50 : 1300,
    );
  }

  if (etape === 'choisir') {
    return (
      <div className="grid gap-8">
        <button type="button" onClick={() => setEtape('ecrire')} className="inline-flex min-h-11 w-fit items-center gap-2 font-semibold text-ink-soft hover:text-ink" disabled={envol}>
          <ArrowLeft size={18} aria-hidden="true" />
          Revenir à ma lettre
        </button>
        <TitreEtape cle="choisir" sousTitre="Il n’y a pas de bon choix. Certaines lettres se gardent, d’autres s’écrivent pour être déposées.">
          Que veux-tu faire de ta lettre&nbsp;?
        </TitreEtape>

        <div
          className={`relative rounded-(--radius-panel) bg-surface p-6 shadow-soft ring-1 ring-line transition-[transform,opacity] duration-[1200ms] ease-(--ease-in) sm:p-9 ${envol ? '-translate-y-24 rotate-[-4deg] opacity-0' : ''}`}
          aria-hidden={envol}
        >
          <p className="line-clamp-6 text-[1.1rem] leading-[1.8] whitespace-pre-line text-ink-soft">{lettre}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={garder}
            disabled={envol}
            className="group flex items-center gap-5 rounded-(--radius-panel) p-6 text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] disabled:opacity-50 sm:p-7"
            style={{ background: deuil.teinte, color: deuil.encre }}
          >
            <svg viewBox="0 0 48 48" className="w-14 shrink-0 transition-transform duration-300 group-hover:rotate-[-4deg]" aria-hidden="true">
              <g style={{ clipPath: 'inset(0 round 10px)' }}>
                <Motif type="losange" s={48} fond={deuil.accent} trame={deuil.teinte} />
              </g>
            </svg>
            <span className="grid gap-1">
              <strong className="text-[1.2rem]">La garder</strong>
              <span className="opacity-80">Dans Mes écrits, avec ton compte. Tu pourras l’exporter en PDF.</span>
            </span>
          </button>
          <button
            type="button"
            onClick={laisserPartir}
            disabled={envol}
            className="group flex items-center gap-5 rounded-(--radius-panel) border-2 border-dashed border-line p-6 text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] disabled:opacity-50 sm:p-7"
          >
            <span className="size-14 shrink-0 rounded-[10px] border-2 border-dashed border-ink-faint transition-transform duration-300 group-hover:-translate-y-1 group-hover:opacity-60" aria-hidden="true" />
            <span className="grid gap-1">
              <strong className="text-[1.2rem]">La laisser partir</strong>
              <span className="text-ink-soft">Elle s’envole, sans être enregistrée nulle part.</span>
            </span>
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {envol ? 'Ta lettre s’envole.' : ''}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-7">
      <TitreEtape sousTitre="Pas besoin de bien écrire. Personne d’autre ne lira ce texte.">Écris à la personne qui te manque.</TitreEtape>

      <div className="overflow-hidden rounded-(--radius-panel) bg-surface shadow-soft ring-1 ring-line">
        <label className="flex items-center gap-3 border-b border-line px-6 py-4 sm:px-9">
          <span className="font-semibold text-ink-soft">À</span>
          <input
            type="text"
            value={destinataire}
            onChange={(e) => setDestinataire(e.target.value)}
            maxLength={60}
            placeholder="Mamie, papa, mon ami·e… (facultatif)"
            className="min-h-11 w-full bg-transparent text-[1.1rem] font-semibold placeholder:font-normal placeholder:text-ink-faint focus:outline-none"
          />
        </label>
        <textarea
          ref={zone}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={20000}
          aria-label="Ta lettre"
          placeholder="Commence ici, ou choisis une piste ci-dessous…"
          className="block min-h-[46vh] w-full resize-y bg-transparent px-6 py-5 text-[1.15rem] leading-[2rem] placeholder:text-ink-faint focus:outline-none sm:px-9"
          style={{
            backgroundImage: 'repeating-linear-gradient(transparent 0 calc(2rem - 1px), var(--line) calc(2rem - 1px) 2rem)',
            backgroundPositionY: '1.25rem',
            backgroundAttachment: 'local',
          }}
        />
      </div>

      <div className="grid gap-3">
        <p className="font-semibold">Une piste pour commencer&nbsp;?</p>
        <div className="flex flex-wrap gap-2">
          {ECRITURE_PISTES.map((p) => (
            <button key={p} type="button" className="puce text-left" onClick={() => ajouterPiste(p)}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <p className="flex items-center gap-2 text-[0.92rem] text-ink-soft">
          <Lock size={15} aria-hidden="true" />
          {mots === 0 ? 'Rien n’est envoyé.' : `${mots} mot${mots > 1 ? 's' : ''} · rien n’est envoyé.`}
        </p>
        <button type="button" className="btn btn-indigo ml-auto" disabled={mots === 0} onClick={() => setEtape('choisir')}>
          J’ai terminé ma lettre
        </button>
      </div>
    </div>
  );
}
