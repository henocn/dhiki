import { Motif, PALETTE_KENTE } from '../illustrations/Tissage.jsx';

const MOTIFS = ['damier', 'bandesH', 'losange', 'chevrons', 'bandesV'];

/*
 * Progression tissée : une bande de carrés kente qui se remplit, un carré par étape franchie.
 * Le carré qui vient d'être tissé apparaît en douceur (désactivé si les animations sont réduites).
 * `couleur` (facultatif) teinte la trame avec la couleur de l'humeur choisie.
 */
export default function BandeTissee({ total, courant, couleur, sombre = false, taille = 26, className = '', libelle = 'Progression' }) {
  const ecart = 6;
  const pas = taille + ecart;
  const contour = sombre ? 'rgba(255,255,255,0.28)' : 'var(--line)';
  return (
    <div
      role="progressbar"
      aria-label={libelle}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(courant, total)}
      aria-valuetext={`Étape ${Math.min(courant + 1, total)} sur ${total}`}
      className={className}
    >
      <svg viewBox={`0 0 ${total * pas - ecart} ${taille}`} className="block h-auto w-full" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const fait = i < courant;
          const actuel = i === courant;
          const fond = PALETTE_KENTE[i % PALETTE_KENTE.length];
          const trame = couleur ?? PALETTE_KENTE[(i + 2) % PALETTE_KENTE.length];
          return (
            <g key={i} transform={`translate(${i * pas} 0)`}>
              {fait ? (
                <g key={`fait-${i}`} className="animate-tisser" style={{ transformBox: 'fill-box', transformOrigin: 'center', clipPath: 'inset(0 round 6px)' }}>
                  <Motif type={MOTIFS[i % MOTIFS.length]} s={taille} fond={fond} trame={trame === fond ? 'var(--gold)' : trame} />
                </g>
              ) : (
                <rect
                  x="1"
                  y="1"
                  width={taille - 2}
                  height={taille - 2}
                  rx="6"
                  fill="none"
                  stroke={actuel ? (sombre ? 'var(--gold)' : 'var(--ink-soft)') : contour}
                  strokeWidth={actuel ? 2 : 1.5}
                  strokeDasharray={actuel ? undefined : '4 4'}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
