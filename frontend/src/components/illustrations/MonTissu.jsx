import { jourLocal } from '../../lib/local.js';
import { humeurDe } from '../../lib/meteo.js';
import { Motif } from './Tissage.jsx';

const MOTIFS = ['bandesH', 'damier', 'losange', 'chevrons', 'bandesV'];

// Choisit un motif stable pour une date (le même jour garde toujours le même dessin).
function motifDuJour(jour) {
  let h = 0;
  for (const c of jour) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MOTIFS[h % MOTIFS.length];
}

/*
 * « Mon tissu » : chaque jour où tu as noté ta météo intérieure tisse un carré de sa couleur.
 * Les jours sans note restent en pointillés, sans reproche : on reprend quand on veut.
 */
export default function MonTissu({ entrees, jours = 28, colonnes = 14, taille = 30, className = '' }) {
  const parJour = new Map(entrees.map((e) => [e.jour, e]));
  const cases = Array.from({ length: jours }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (jours - 1 - i));
    const jour = jourLocal(d);
    return { jour, entree: parJour.get(jour), date: d };
  });
  const ecart = 4;
  const pas = taille + ecart;
  const rangees = Math.ceil(jours / colonnes);
  const notes = cases.filter((c) => c.entree).length;

  return (
    <svg
      viewBox={`0 0 ${colonnes * pas - ecart} ${rangees * pas - ecart}`}
      className={className}
      role="img"
      aria-label={`Ton tissu des ${jours} derniers jours : ${notes} jour${notes > 1 ? 's' : ''} noté${notes > 1 ? 's' : ''}.`}
    >
      {cases.map(({ jour, entree, date }, i) => {
        const x = (i % colonnes) * pas;
        const y = Math.floor(i / colonnes) * pas;
        const humeur = entree ? humeurDe(entree.humeur) : null;
        return (
          <g key={jour} transform={`translate(${x} ${y})`}>
            <title>{`${date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} : ${humeur ? humeur.libelle : 'pas de note'}`}</title>
            {humeur ? (
              <g style={{ clipPath: 'inset(0 round 6px)' }}>
                <Motif type={motifDuJour(jour)} s={taille} fond={humeur.couleur} trame="rgba(255,255,255,0.32)" />
              </g>
            ) : (
              <rect x="1" y="1" width={taille - 2} height={taille - 2} rx="6" fill="none" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="4 4" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
