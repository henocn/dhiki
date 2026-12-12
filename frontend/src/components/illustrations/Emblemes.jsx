import { themeDe } from '../../lib/themes.js';
import { Motif } from './Tissage.jsx';

const OR = '#f2b33d';
const PALME = '#16735a';

// Petite étoile à quatre branches.
function Etoile({ x, y, r, fill }) {
  return <path d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} fill={fill} />;
}

// Trois blocs kente posés en bas de l'emblème, comme une signature.
function Lisiere({ couleurs, y = 136 }) {
  return (
    <g>
      {couleurs.map((c, i) => (
        <g key={i} transform={`translate(${16 + i * 15} ${y})`}>
          <Motif type={['damier', 'bandesH', 'losange'][i % 3]} s={12} fond={c[0]} trame={c[1]} />
        </g>
      ))}
    </g>
  );
}

const DESSINS = {
  // Le nœud qui se dénoue : une ligne emmêlée devient une vague calme.
  anxiete: ({ accent, encre }) => (
    <>
      <path
        d="M18 78C26 40 62 42 52 74S18 108 44 104 78 58 62 88 36 70 70 80C92 88 102 62 122 70S142 86 148 78"
        fill="none"
        stroke={accent}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="148" cy="78" r="7" fill={OR} />
      <Lisiere couleurs={[[encre, OR], [accent, '#ffffff'], [OR, encre]]} />
    </>
  ),
  // Lune, étoiles et couverture rayée.
  sommeil: ({ accent, clair }) => (
    <>
      <mask id="emb-lune">
        <rect width="160" height="160" fill="#fff" />
        <circle cx="106" cy="54" r="32" fill="#000" />
      </mask>
      <circle cx="86" cy="68" r="38" fill={accent} mask="url(#emb-lune)" />
      <Etoile x={38} y={40} r={8} fill={clair} />
      <Etoile x={128} y={104} r={6} fill={clair} />
      <Etoile x={46} y={100} r={4.5} fill={accent} />
      {[122, 134, 146].map((y, i) => (
        <line key={y} x1={20 + i * 8} y1={y} x2={140 - i * 14} y2={y} stroke={clair} strokeOpacity={0.55 - i * 0.12} strokeWidth="6" strokeLinecap="round" />
      ))}
    </>
  ),
  // Un soleil qui se lève et des marches qui montent.
  confiance: ({ accent, encre }) => (
    <>
      <clipPath id="emb-horizon">
        <rect width="160" height="118" />
      </clipPath>
      <g clipPath="url(#emb-horizon)">
        <circle cx="62" cy="118" r="34" fill={accent} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1="62" y1="70" x2="62" y2="60" stroke={accent} strokeWidth="4" strokeLinecap="round" transform={`rotate(${-75 + i * 25} 62 118)`} />
        ))}
      </g>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={102 + i * 16} y={98 - i * 16} width="13" height={20 + i * 16} rx="3" fill={encre} />
      ))}
      <line x1="14" y1="119" x2="148" y2="119" stroke={encre} strokeWidth="4" strokeLinecap="round" />
      <Lisiere couleurs={[[accent, OR], [encre, '#ffffff'], [OR, accent]]} />
    </>
  ),
  // Deux cercles qui se rencontrent : l'espace partagé est tissé.
  relations: ({ accent, encre }) => (
    <>
      <clipPath id="emb-cercle-a">
        <circle cx="62" cy="76" r="38" />
      </clipPath>
      <g clipPath="url(#emb-cercle-a)">
        <circle cx="98" cy="76" r="38" fill={accent} />
        {[52, 62, 72, 82, 92].map((y) => (
          <rect key={y} x="58" y={y} width="44" height="4" fill={OR} opacity="0.7" />
        ))}
      </g>
      <circle cx="62" cy="76" r="38" fill="none" stroke={encre} strokeWidth="5" />
      <circle cx="98" cy="76" r="38" fill="none" stroke={encre} strokeWidth="5" />
      <Lisiere couleurs={[[encre, OR], [accent, encre], [OR, accent]]} />
    </>
  ),
  // Une feuille qui tombe, et une pousse qui revient.
  deuil: ({ accent, encre }) => (
    <>
      <path d="M96 84C72 100 118 112 76 128" fill="none" stroke={encre} strokeWidth="2.5" strokeDasharray="4 6" strokeLinecap="round" />
      <g transform="translate(98 56) rotate(38)">
        <path d="M0-26C18-12 18 12 0 28C-18 12-18-12 0-26Z" fill={accent} />
        <path d="M0-20V22" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>
      <line x1="16" y1="130" x2="146" y2="130" stroke={encre} strokeWidth="4" strokeLinecap="round" />
      <path d="M120 130V116" stroke={PALME} strokeWidth="3" strokeLinecap="round" />
      <path d="M120 120C112 118 108 112 109 106C116 107 120 112 120 120Z" fill={PALME} />
      <path d="M120 116C127 113 132 108 131 102C124 103 120 108 120 116Z" fill={PALME} />
    </>
  ),
  // Trois vagues d'émotions, de couleurs différentes, qui se suivent.
  emotions: ({ accent, encre }) => (
    <>
      {[
        [54, accent],
        [80, OR],
        [106, encre],
      ].map(([y, c], i) => (
        <path
          key={y}
          d={`M18 ${y}C38 ${y - 22} 58 ${y + 22} 80 ${y}S122 ${y - 22} 142 ${y}`}
          fill="none"
          stroke={c}
          strokeWidth="11"
          strokeLinecap="round"
          transform={`translate(${i * 4 - 4} 0)`}
        />
      ))}
      <Lisiere couleurs={[[accent, OR], [OR, encre], [encre, accent]]} />
    </>
  ),
  // Une cible calme au centre, les distractions qui s'éloignent.
  concentration: ({ accent, encre }) => (
    <>
      <circle cx="80" cy="74" r="52" fill="none" stroke={encre} strokeWidth="4" strokeDasharray="40 14" strokeLinecap="round" />
      <circle cx="80" cy="74" r="36" fill="none" stroke={accent} strokeWidth="5" strokeDasharray="70 10" strokeLinecap="round" transform="rotate(30 80 74)" />
      <circle cx="80" cy="74" r="20" fill="none" stroke={encre} strokeWidth="4" />
      <circle cx="80" cy="74" r="8" fill={OR} />
      <circle cx="20" cy="24" r="4" fill={encre} opacity="0.35" />
      <circle cx="146" cy="30" r="3" fill={encre} opacity="0.25" />
      <circle cx="144" cy="128" r="4" fill={accent} opacity="0.35" />
      <Lisiere couleurs={[[encre, OR], [accent, encre], [OR, encre]]} />
    </>
  ),
  // Une empreinte unique, faite de fils.
  identite: ({ accent, clair }) => (
    <>
      {[12, 22, 32, 42, 52].map((r, i) => (
        <circle
          key={r}
          cx="80"
          cy="76"
          r={r}
          fill="none"
          stroke={i % 2 ? clair : accent}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={`${r * 3.4} ${r * 0.9 + 6}`}
          transform={`rotate(${i * 47} 80 76)`}
        />
      ))}
      <circle cx="80" cy="76" r="4" fill={accent} />
      <Lisiere couleurs={[[accent, '#2b3990'], [clair, '#ffffff'], ['#ffffff', accent]]} />
    </>
  ),
};

// Emblème illustré d'un thème (SVG sur mesure, sans image à télécharger).
export default function Embleme({ slug, className = '', style }) {
  const theme = themeDe(slug);
  const Dessin = DESSINS[slug];
  if (!Dessin) {
    return (
      <svg viewBox="0 0 160 160" className={className} style={style} aria-hidden="true">
        <circle cx="80" cy="76" r="40" fill={theme.accent} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 160" className={className} style={style} aria-hidden="true">
      <Dessin {...theme} />
    </svg>
  );
}
