/*
 * Petites illustrations animées, une par type d'exercice : elles montrent ce qu'on va faire
 * (respirer, compter 5-4-3-2-1, écrire, écouter…) au lieu d'une icône générique.
 * `couleur` = encre de la carte, `accent` = couleur d'appui.
 */
export default function MotifOutil({ type, couleur = 'currentColor', accent = '#f2b33d', className = '' }) {
  const commun = { viewBox: '0 0 120 80', className, 'aria-hidden': true, fill: 'none' };

  if (type === 'respiration') {
    return (
      <svg {...commun}>
        <g style={{ transformOrigin: '60px 40px' }} className="animate-respire motion-reduce:animate-none">
          <circle cx="60" cy="40" r="34" stroke={couleur} strokeOpacity="0.25" strokeWidth="1.5" />
          <circle cx="60" cy="40" r="24" stroke={couleur} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="60" cy="40" r="14" fill={accent} />
        </g>
      </svg>
    );
  }
  if (type === 'ancrage') {
    return (
      <svg {...commun}>
        {[5, 4, 3, 2, 1].map((n, i) => (
          <g key={n}>
            <circle cx={14 + i * 23} cy="36" r={11 - i * 1.6} fill={i === 0 ? accent : couleur} fillOpacity={i === 0 ? 1 : 0.75 - i * 0.12} />
            <text x={14 + i * 23} y="66" textAnchor="middle" fontSize="11" fontWeight="700" fill={couleur} opacity="0.7">
              {n}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (type === 'scan') {
    return (
      <svg {...commun}>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={30 + Math.abs(2.5 - i) * 6} y={8 + i * 11} width={60 - Math.abs(2.5 - i) * 12} height="6" rx="3" fill={couleur} fillOpacity={0.18 + i * 0.1} />
        ))}
        <rect x="20" y="8" width="80" height="3" rx="1.5" fill={accent} className="animate-balayage motion-reduce:animate-none" />
      </svg>
    );
  }
  if (type === 'journal' || type === 'ecriture') {
    return (
      <svg {...commun}>
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M16 ${18 + i * 15} q8 -6 16 0 t16 0 t16 0 t16 0 ${i < 3 ? 't16 0 t16 0' : ''}`}
            stroke={i === 3 ? accent : couleur}
            strokeOpacity={i === 3 ? 1 : 0.55}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }
  if (type === 'ecoute') {
    return (
      <svg {...commun}>
        <path d="M14 14 h50 a8 8 0 0 1 8 8 v16 a8 8 0 0 1 -8 8 h-34 l-10 9 v-9 h-6 a8 8 0 0 1 -8 -8 v-16 a8 8 0 0 1 8 -8z" fill={couleur} fillOpacity="0.2" />
        <path d="M56 32 h44 a8 8 0 0 1 8 8 v14 a8 8 0 0 1 -8 8 h-4 v9 l-10 -9 h-30 a8 8 0 0 1 -8 -8 v-14 a8 8 0 0 1 8 -8z" fill={accent} />
      </svg>
    );
  }
  if (type === 'limites') {
    return (
      <svg {...commun}>
        <circle cx="60" cy="40" r="30" stroke={couleur} strokeOpacity="0.5" strokeWidth="2" strokeDasharray="5 6" />
        <circle cx="60" cy="40" r="13" fill={accent} />
        <circle cx="104" cy="16" r="6" fill={couleur} fillOpacity="0.4" />
        <circle cx="14" cy="64" r="5" fill={couleur} fillOpacity="0.4" />
      </svg>
    );
  }
  if (type === 'valeurs') {
    return (
      <svg {...commun}>
        <path d="M60 6 L68 32 L94 40 L68 48 L60 74 L52 48 L26 40 L52 32 Z" fill={accent} />
        <circle cx="60" cy="40" r="34" stroke={couleur} strokeOpacity="0.3" strokeWidth="1.5" />
      </svg>
    );
  }
  if (type === 'pomodoro') {
    return (
      <svg {...commun}>
        <circle cx="60" cy="42" r="28" stroke={couleur} strokeOpacity="0.2" strokeWidth="6" />
        <path d="M60 14 a28 28 0 0 1 26 38" stroke={accent} strokeWidth="6" strokeLinecap="round" />
        <path d="M60 42 L60 26" stroke={couleur} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...commun}>
      <circle cx="60" cy="40" r="20" fill={accent} />
    </svg>
  );
}
