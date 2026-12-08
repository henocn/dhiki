import { useMemo } from 'react';

/*
 * Bande tissée inspirée du kente éwé : une grille de blocs, chacun portant un motif simple
 * (bandes, damier, losange, chevrons). C'est la signature visuelle de Dhiki :
 * on retisse le fil, un carré à la fois.
 */

export const PALETTE_KENTE = ['var(--gold)', 'var(--indigo)', 'var(--palm)', 'var(--clay)', 'var(--indigo-deep)'];
export const PALETTE_DOUCE = ['var(--gold)', 'var(--lagoon)', 'var(--lilac)', 'var(--palm-tint)', 'var(--indigo-tint)'];

const MOTIFS = ['bandesH', 'bandesV', 'damier', 'losange', 'chevrons', 'plein'];

// Générateur pseudo-aléatoire déterministe (mulberry32) : le même seed donne toujours le même tissu.
export function aleatoire(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Dessine le motif d'un bloc de taille s, avec une couleur de fond et une couleur de trame.
export function Motif({ type, s, fond, trame }) {
  const q = s / 4;
  switch (type) {
    case 'bandesH':
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          <rect y={q * 0.6} width={s} height={q * 0.7} fill={trame} />
          <rect y={q * 2.6} width={s} height={q * 0.7} fill={trame} />
        </>
      );
    case 'bandesV':
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          {[0.5, 1.6, 2.7].map((x) => (
            <rect key={x} x={q * x} width={q * 0.55} height={s} fill={trame} />
          ))}
        </>
      );
    case 'damier':
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          <rect width={s / 2} height={s / 2} fill={trame} />
          <rect x={s / 2} y={s / 2} width={s / 2} height={s / 2} fill={trame} />
        </>
      );
    case 'losange':
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          <path d={`M${s / 2} ${q * 0.5}L${s - q * 0.5} ${s / 2}L${s / 2} ${s - q * 0.5}L${q * 0.5} ${s / 2}Z`} fill={trame} />
        </>
      );
    case 'chevrons':
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          <path d={`M0 ${q * 1.6}L${s / 2} ${q * 0.4}L${s} ${q * 1.6}V${q * 2.4}L${s / 2} ${q * 1.2}L0 ${q * 2.4}Z`} fill={trame} />
          <path d={`M0 ${q * 3.2}L${s / 2} ${q * 2}L${s} ${q * 3.2}V${q * 4}L${s / 2} ${q * 2.8}L0 ${q * 4}Z`} fill={trame} />
        </>
      );
    default:
      return (
        <>
          <rect width={s} height={s} fill={fond} />
          <rect y={s / 2 - q * 0.12} width={s} height={q * 0.24} fill={trame} opacity="0.6" />
        </>
      );
  }
}

// Calcule la grille de blocs (motif + couleurs) pour un seed donné.
function useGrille({ colonnes, rangees, seed, palette }) {
  return useMemo(() => {
    const rnd = aleatoire(seed);
    const blocs = [];
    for (let r = 0; r < rangees; r++) {
      for (let c = 0; c < colonnes; c++) {
        const i = Math.floor(rnd() * palette.length);
        let j = Math.floor(rnd() * palette.length);
        if (j === i) j = (j + 1) % palette.length;
        blocs.push({ r, c, type: MOTIFS[Math.floor(rnd() * MOTIFS.length)], fond: palette[i], trame: palette[j] });
      }
    }
    return blocs;
  }, [colonnes, rangees, seed, palette]);
}

// Bande kente en SVG. `anime` tisse les blocs un à un (une seule fois, à l'apparition).
export default function Tissage({ colonnes = 24, rangees = 2, taille = 28, seed = 7, palette = PALETTE_KENTE, anime = false, ecart = 2, className = '', titre }) {
  const blocs = useGrille({ colonnes, rangees, seed, palette });
  const pas = taille + ecart;
  return (
    <svg
      viewBox={`0 0 ${colonnes * pas - ecart} ${rangees * pas - ecart}`}
      className={className}
      role={titre ? 'img' : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
      preserveAspectRatio="xMidYMid slice"
    >
      {blocs.map((b) => (
        <g key={`${b.r}-${b.c}`} transform={`translate(${b.c * pas} ${b.r * pas})`}>
          {/* L'animation vit sur un groupe intérieur : une transformation CSS écraserait la position. */}
          <g
            className={anime ? 'animate-tisser' : undefined}
            style={anime ? { animationDelay: `${b.c * 35 + b.r * 120}ms`, transformBox: 'fill-box', transformOrigin: 'center' } : undefined}
          >
            <Motif type={b.type} s={taille} fond={b.fond} trame={b.trame} />
          </g>
        </g>
      ))}
    </svg>
  );
}
