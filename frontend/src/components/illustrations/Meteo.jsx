/*
 * Icônes « météo intérieure » dessinées sur mesure (48×48, deux tons).
 * `couleur` = couleur principale de l'humeur ; le second ton dérive de currentColor.
 */
const NUAGE = 'M14 34h20a7 7 0 0 0 0-14 10 10 0 0 0-19-2A8 8 0 0 0 14 34Z';

const DESSINS = {
  soleil: (c) => (
    <>
      <circle cx="24" cy="24" r="9" fill={c} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1="24" y1="6" x2="24" y2="10.5" stroke={c} strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${i * 45} 24 24)`} />
      ))}
    </>
  ),
  calme: (c) => (
    <>
      <circle cx="24" cy="18" r="7" fill={c} opacity="0.35" />
      <path d="M8 30c4-4 8-4 12 0s8 4 12 0 6-3 8-1" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <path d="M12 37c3-3 6-3 9 0s6 3 9 0" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  eclaircie: (c) => (
    <>
      <circle cx="30" cy="17" r="7" fill="#f2b33d" />
      <path d={NUAGE} fill={c} transform="translate(-3 2)" />
    </>
  ),
  lune: (c) => (
    <>
      <path d="M30 8a14 14 0 1 0 10 24A16 16 0 0 1 30 8Z" fill={c} />
      <circle cx="13" cy="12" r="1.6" fill={c} />
      <circle cx="9" cy="22" r="1.1" fill={c} />
    </>
  ),
  vent: (c) => (
    <>
      <path d="M6 18h22a5 5 0 1 0-5-5" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <path d="M6 26h30a5 5 0 1 1-5 5" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <path d="M6 34h12" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  brouillard: (c) => (
    <>
      {[14, 21, 28, 35].map((y, i) => (
        <line key={y} x1={8 + (i % 2) * 5} y1={y} x2={40 - (i % 2) * 7} y2={y} stroke={c} strokeWidth="3" strokeLinecap="round" opacity={1 - i * 0.18} />
      ))}
    </>
  ),
  pluie: (c) => (
    <>
      <path d={NUAGE} fill={c} transform="translate(0 -6)" />
      {[16, 24, 32].map((x) => (
        <line key={x} x1={x} y1="33" x2={x - 2} y2="40" stroke={c} strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
      ))}
    </>
  ),
  orage: (c) => (
    <>
      <path d={NUAGE} fill={c} transform="translate(0 -6)" />
      <path d="M25 29l-5 8h5l-3 7 8-10h-5l3-5Z" fill="#f2b33d" />
    </>
  ),
  nuit: (c) => (
    <>
      <circle cx="24" cy="24" r="15" fill={c} />
      <circle cx="24" cy="24" r="15" fill="none" stroke={c} strokeWidth="2" opacity="0.4" transform="scale(1.18) translate(-3.6 -3.6)" />
      <circle cx="30" cy="18" r="1.4" fill="#f2b33d" />
    </>
  ),
};

// Icône de météo intérieure.
export default function MeteoIcone({ icone, couleur, taille = 40, className = '' }) {
  const dessin = DESSINS[icone];
  if (!dessin) return null;
  return (
    <svg viewBox="0 0 48 48" width={taille} height={taille} className={className} aria-hidden="true">
      {dessin(couleur)}
    </svg>
  );
}
