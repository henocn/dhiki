// Logo DHIKI : un soleil posé sur deux fils tissés (la lagune, le kente), et le nom en minuscules.
export function Marque({ taille = 34, className = '' }) {
  return (
    <svg viewBox="0 0 40 40" width={taille} height={taille} className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="var(--indigo-deep)" />
      <circle cx="20" cy="18" r="9" fill="#f2b33d" />
      <rect x="7" y="24" width="26" height="3.2" rx="1.6" fill="#7cc8bc" />
      <rect x="11" y="29.5" width="18" height="3.2" rx="1.6" fill="#f2b33d" opacity="0.85" />
      <rect x="15" y="24" width="3.2" height="3.2" fill="var(--indigo-deep)" />
      <rect x="23" y="29.5" width="3.2" height="3.2" fill="var(--indigo-deep)" />
    </svg>
  );
}

export default function Logo({ taille = 34, clair = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Marque taille={taille} />
      <span className={`font-display text-[1.45rem] leading-none font-extrabold tracking-[-0.03em] ${clair ? 'text-white' : 'text-ink'}`}>dhiki</span>
    </span>
  );
}
