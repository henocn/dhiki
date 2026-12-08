import { useMemo } from 'react';
import { aleatoire } from './Tissage.jsx';

/*
 * Scènes vivantes des exercices de respiration, dans l'esprit de l'ouverture de l'accueil.
 * Chaque scène a un seul geste qui suit le souffle (niveau : 0 = poumons vides, 1 = pleins) :
 *  - lagune   : le soleil sort de l'eau en inspirant, se recouche en expirant ;
 *  - vagues   : la vague monte sur le sable en inspirant, se retire en expirant (jour) ;
 *  - nuit     : la même plage sous la lune, pour s'endormir ;
 *  - collines : un cerf-volant kente s'élève au-dessus des collines de Kpalimé ;
 *  - baobab   : le ciel se réchauffe en inspirant et se rafraîchit en expirant (la colère redescend).
 * `duree` est le temps (en s) pour atteindre le niveau visé : la phase en cours.
 * Le dessin vit dans un cadre 800 × 450 ; l'essentiel reste au centre, lisible même recadré sur mobile.
 */

export const SCENE_PAR_EXERCICE = {
  'respiration-4-7-8': 'lagune',
  'respiration-sommeil': 'nuit',
  'respiration-concentration': 'collines',
  'respiration-colere': 'baobab',
  'respiration-urgence': 'vagues',
};
const ORDRE = ['lagune', 'vagues', 'collines', 'baobab', 'nuit'];

// Scène d'un exercice : celle prévue, sinon une scène stable tirée de son slug.
export function sceneDe(exercice) {
  if (exercice?.config?.scene && ORDRE.includes(exercice.config.scene)) return exercice.config.scene;
  if (SCENE_PAR_EXERCICE[exercice?.slug]) return SCENE_PAR_EXERCICE[exercice.slug];
  const h = [...(exercice?.slug ?? '')].reduce((s, c) => s + c.charCodeAt(0), 0);
  return ORDRE[h % ORDRE.length];
}

const DOUX = 'cubic-bezier(0.45,0,0.55,1)';
const suit = (duree, prop = 'transform') => `${prop} ${duree}s ${DOUX}`;

// Cocotier en silhouette, pied posé en (x, y).
function Palmier({ x, y, s = 1, miroir = false, couleur }) {
  const t = miroir ? `translate(${x + 62 * s} ${y - 200 * s}) scale(${-s} ${s})` : `translate(${x - 62 * s} ${y - 200 * s}) scale(${s})`;
  return (
    <g transform={t} fill={couleur}>
      <path d="M55 200 C53 150 49 104 63 52 L70 54 C58 104 61 150 64 200 Z" />
      <path d="M67 50 C41 30 16 40 2 64 C20 49 42 45 67 55 Z" />
      <path d="M67 50 C51 20 31 9 12 13 C32 22 49 34 65 53 Z" />
      <path d="M67 50 C71 19 86 5 106 3 C91 18 79 33 69 53 Z" />
      <path d="M67 50 C93 33 113 42 122 66 C105 51 89 48 68 55 Z" />
      <path d="M67 51 C60 62 47 85 41 102 C53 83 63 67 69 55 Z" />
      <path d="M67 51 C79 64 93 83 97 100 C85 83 75 67 66 55 Z" />
    </g>
  );
}

// Étoiles fixes qui scintillent.
function Etoiles({ n, hauteur = 220, graine = 5 }) {
  const etoiles = useMemo(() => {
    const r = aleatoire(graine);
    return Array.from({ length: n }, () => ({ x: r() * 800, y: r() * hauteur, t: 0.8 + r() * 1.6, d: r() * 4 }));
  }, [n, hauteur, graine]);
  return etoiles.map((e, i) => (
    <circle key={i} cx={e.x} cy={e.y} r={e.t} fill="#fff" className="animate-scintille motion-reduce:animate-none" style={{ animationDelay: `${-e.d}s` }} />
  ));
}

/* ── Lagune : le soleil se lève et se couche sur l'eau ──────────────── */
function Lagune({ niveau, duree }) {
  const H = 285;
  return (
    <>
      <defs>
        <linearGradient id="sc-l-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2466" />
          <stop offset="0.35" stopColor="#4a3a85" />
          <stop offset="0.7" stopColor="#c05a6e" />
          <stop offset="1" stopColor="#f6a65c" />
        </linearGradient>
        <linearGradient id="sc-l-eau" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4a7e" />
          <stop offset="0.45" stopColor="#33306b" />
          <stop offset="1" stopColor="#1a1c4a" />
        </linearGradient>
        <radialGradient id="sc-l-soleil" cx="42%" cy="36%" r="70%">
          <stop offset="0" stopColor="#fff1c0" />
          <stop offset="0.55" stopColor="#f9c04f" />
          <stop offset="1" stopColor="#ea8a2a" />
        </radialGradient>
        <radialGradient id="sc-l-halo" r="50%">
          <stop offset="0" stopColor="#ffcf6a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffcf6a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sc-l-ciel)" />
      <Etoiles n={18} hauteur={150} />
      <g style={{ transform: `translateY(${-niveau * 135}px)`, transition: suit(duree) }}>
        <circle cx="430" cy={H} r="150" fill="url(#sc-l-halo)" style={{ opacity: 0.45 + niveau * 0.55, transition: suit(duree, 'opacity') }} />
        <circle cx="430" cy={H} r="50" fill="url(#sc-l-soleil)" />
      </g>
      <rect y={H} width="800" height={450 - H} fill="url(#sc-l-eau)" />
      <rect y={H} width="800" height="1.5" fill="#fff" opacity="0.25" />
      {/* Reflet : des éclats qui miroitent, plus vifs quand le soleil est haut */}
      <g style={{ opacity: 0.35 + niveau * 0.65, transition: suit(duree, 'opacity') }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <rect
            key={i}
            x={430 - (34 + i * 9)}
            y={H + 6 + i * i * 1.6 + i * 6}
            width={(34 + i * 9) * 2}
            height={2 + i * 0.35}
            rx="2"
            fill={i % 3 ? '#f7bd48' : '#ffe2a0'}
            opacity={0.9 - i * 0.07}
            className="scene-miroite motion-reduce:animate-none"
            style={{ animationDelay: `${-i * 0.6}s` }}
          />
        ))}
      </g>
      <path d={`M0 ${H} L0 ${H - 16} Q90 ${H - 26} 210 ${H - 8} Q260 ${H - 2} 300 ${H} Z`} fill="#120f2e" />
      <path d={`M800 ${H} L800 ${H - 20} Q700 ${H - 28} 610 ${H - 6} Q570 ${H} 540 ${H} Z`} fill="#120f2e" />
      <Palmier x={70} y={H - 14} s={0.85} couleur="#120f2e" />
      <Palmier x={150} y={H - 10} s={0.55} miroir couleur="#120f2e" />
      <Palmier x={730} y={H - 16} s={0.95} miroir couleur="#120f2e" />
      {/* Pirogue qui traverse doucement */}
      <g className="scene-derive motion-reduce:animate-none">
        <g transform={`translate(0 ${H + 52})`} fill="#3b4a86">
          <path d="M0 18 Q40 28 80 18 L74 23 Q40 31 6 23 Z" />
          <path d="M39 18 L40 4 L42 18 Z" />
          <circle cx="40.5" cy="0" r="3" />
          <path d="M33 -6 L55 30" stroke="#3b4a86" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

/* ── Plage : la vague monte et se retire (jour ou nuit) ─────────────── */
function Plage({ niveau, duree, nuit }) {
  const c = nuit
    ? { ciel: ['#070a26', '#14205a', '#2c3c86'], mer: ['#2a3d86', '#15215a'], vague: '#3a55a8', ecume: '#dfe6ff', sable: '#3b3a5e', mouille: '#2c2c4e', astre: '#f4efdc', silhouette: '#0a0c27' }
    : { ciel: ['#3a7bb3', '#8fcfd8', '#fde3b6'], mer: ['#2f9aa3', '#1f6f86'], vague: '#45b3b3', ecume: '#ffffff', sable: '#f1d6a3', mouille: '#d9b97f', astre: '#fff1c0', silhouette: '#1d4a4a' };
  const MER = 230;
  const bord = 'Q760 342 720 330 T640 330 T560 330 T480 330 T400 330 T320 330 T240 330 T160 330 T80 330 T0 330';
  return (
    <>
      <defs>
        <linearGradient id="sc-p-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.ciel[0]} />
          <stop offset="0.6" stopColor={c.ciel[1]} />
          <stop offset="1" stopColor={c.ciel[2]} />
        </linearGradient>
        <linearGradient id="sc-p-mer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.mer[0]} />
          <stop offset="1" stopColor={c.mer[1]} />
        </linearGradient>
        <radialGradient id="sc-p-halo" r="50%">
          <stop offset="0" stopColor={c.astre} stopOpacity={nuit ? 0.35 : 0.55} />
          <stop offset="1" stopColor={c.astre} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sc-p-ciel)" />
      {nuit && <Etoiles n={60} hauteur={210} graine={9} />}
      {/* Astre, qui s'éclaire un peu avec le souffle */}
      <g style={{ transform: `translateY(${-niveau * 22}px)`, transition: suit(duree) }}>
        <circle cx="500" cy="120" r="110" fill="url(#sc-p-halo)" style={{ opacity: 0.6 + niveau * 0.4, transition: suit(duree, 'opacity') }} />
        <circle cx="500" cy="120" r={nuit ? 30 : 36} fill={c.astre} />
        {nuit && <circle cx="512" cy="112" r="27" fill="#14205a" opacity="0.18" />}
      </g>
      {/* Mer, sable */}
      <rect y={MER} width="800" height="120" fill="url(#sc-p-mer)" />
      <g opacity="0.35">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={500 - 40 + i * 4} y={MER + 8 + i * 12} width={80 - i * 8} height="2" rx="1" fill={c.astre} className="scene-miroite motion-reduce:animate-none" style={{ animationDelay: `${-i * 0.8}s` }} />
        ))}
      </g>
      <rect y="300" width="800" height="150" fill={c.sable} />
      {/* Sable mouillé : suit la vague avec un léger retard */}
      <g style={{ transform: `translateY(${niveau * 56}px)`, transition: `${suit(duree)} 0.6s` }}>
        <path d={`M800 300 L800 334 ${bord} L0 300 Z`} fill={c.mouille} opacity="0.75" />
      </g>
      {/* La vague : son corps s'étire depuis la mer, son bord d'écume avance sur le sable */}
      <rect y="286" width="800" height="44" fill={c.vague} opacity="0.95" style={{ transformBox: 'view-box', transformOrigin: '0 286px', transform: `scaleY(${1 + (niveau * 52) / 44})`, transition: suit(duree) }} />
      <g style={{ transform: `translateY(${niveau * 52}px)`, transition: suit(duree) }}>
        <path d={`M800 320 L800 330 ${bord} L0 320 Z`} fill={c.vague} opacity="0.95" />
        <path d={`M800 330 ${bord}`} fill="none" stroke={c.ecume} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
        <path d={`M800 321 ${bord.replace(/330/g, '321').replace('342', '331')}`} fill="none" stroke={c.ecume} strokeWidth="1.5" opacity="0.4" />
      </g>
      <rect y={MER} width="800" height="1.5" fill="#fff" opacity="0.3" />
      <Palmier x={60} y={330} s={1.15} couleur={c.silhouette} />
      <Palmier x={760} y={325} s={0.9} miroir couleur={c.silhouette} />
    </>
  );
}

/* ── Collines : un cerf-volant s'élève au-dessus des collines ───────── */
function Collines({ niveau, duree }) {
  const KENTE = ['#e8632f', '#f7bd48', '#1f8a5b', '#2f3685'];
  return (
    <>
      <defs>
        <linearGradient id="sc-c-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f6fb0" />
          <stop offset="0.55" stopColor="#8fd0e0" />
          <stop offset="1" stopColor="#fbe7c2" />
        </linearGradient>
        <linearGradient id="sc-c-brume" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sc-c-fil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sc-c-ciel)" />
      <circle cx="600" cy="90" r="34" fill="#fff4cf" opacity="0.9" />
      {/* Nuages qui passent */}
      <g className="scene-nuages motion-reduce:animate-none" fill="#fff" opacity="0.8">
        <g transform="translate(80 70)">
          <ellipse cx="0" cy="0" rx="46" ry="14" />
          <ellipse cx="22" cy="-10" rx="26" ry="14" />
        </g>
        <g transform="translate(470 40)">
          <ellipse cx="0" cy="0" rx="36" ry="10" />
          <ellipse cx="-14" cy="-7" rx="18" ry="10" />
        </g>
      </g>
      {/* Collines en trois plans, avec la brume entre elles */}
      <path d="M0 300 Q120 230 240 262 T480 240 T800 250 L800 450 L0 450 Z" fill="#7fb59a" />
      <rect y="250" width="1600" height="70" fill="url(#sc-c-brume)" className="scene-brume motion-reduce:animate-none" />
      <path d="M0 340 Q160 280 330 318 T620 300 T800 310 L800 450 L0 450 Z" fill="#3f8f68" />
      <path d="M0 395 Q200 340 420 380 T800 360 L800 450 L0 450 Z" fill="#1f6b4a" />
      {/* Cerf-volant : monte en inspirant, redescend en expirant */}
      <g style={{ transform: `translateY(${-niveau * 175}px)`, transition: suit(duree) }}>
        <g transform="translate(460 235)">
          <path d="M0 26 L-150 260" stroke="url(#sc-c-fil)" strokeWidth="1.5" />
          <g className="scene-balance motion-reduce:animate-none">
            <path d="M0 -30 L22 0 L0 0 Z" fill={KENTE[0]} />
            <path d="M0 -30 L-22 0 L0 0 Z" fill={KENTE[1]} />
            <path d="M-22 0 L0 0 L0 30 Z" fill={KENTE[2]} />
            <path d="M22 0 L0 0 L0 30 Z" fill={KENTE[3]} />
            <path d="M0 -30 L0 30 M-22 0 L22 0" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
            <path d="M0 30 Q-10 48 4 62 T-4 96" fill="none" stroke="#fff" strokeWidth="1.5" />
            {[46, 66, 86].map((y, i) => (
              <path key={y} d={`M${i % 2 ? 4 : -4} ${y} l-6 -4 l0 8 Z M${i % 2 ? 4 : -4} ${y} l6 -4 l0 8 Z`} fill={KENTE[i]} />
            ))}
          </g>
        </g>
      </g>
      <Palmier x={690} y={372} s={0.6} miroir couleur="#174f37" />
    </>
  );
}

/* ── Baobab : le ciel chauffe puis se rafraîchit ──────────────────────── */
function Baobab({ niveau, duree }) {
  const braises = useMemo(() => {
    const r = aleatoire(13);
    return Array.from({ length: 16 }, () => ({ x: 220 + r() * 360, y: 120 + r() * 200, t: 1.2 + r() * 1.8, d: r() * 4 }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="sc-b-frais" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1f5e" />
          <stop offset="0.6" stopColor="#5a4f9e" />
          <stop offset="1" stopColor="#d8a7b0" />
        </linearGradient>
        <linearGradient id="sc-b-chaud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5e1a2e" />
          <stop offset="0.55" stopColor="#d4542e" />
          <stop offset="1" stopColor="#f7b84a" />
        </linearGradient>
        <radialGradient id="sc-b-soleil" r="50%">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="0.5" stopColor="#f39a3c" stopOpacity="0.6" />
          <stop offset="1" stopColor="#f39a3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#sc-b-frais)" />
      <rect width="800" height="450" fill="url(#sc-b-chaud)" style={{ opacity: niveau * 0.9, transition: suit(duree, 'opacity') }} />
      <Etoiles n={24} hauteur={160} graine={21} />
      <circle cx="560" cy="330" r="150" fill="url(#sc-b-soleil)" style={{ opacity: 0.35 + niveau * 0.65, transition: suit(duree, 'opacity') }} />
      {/* Lucioles autour de l'arbre */}
      {braises.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.t} fill="#ffe08a" className="animate-scintille motion-reduce:animate-none" style={{ animationDelay: `${-b.d}s` }} />
      ))}
      {/* Savane */}
      <path d="M0 360 Q200 340 400 352 T800 345 L800 450 L0 450 Z" fill="#1a1433" />
      {/* Baobab */}
      <g fill="#1a1433" stroke="#1a1433" strokeLinecap="round">
        <path d="M352 362 C356 320 358 270 362 222 L438 222 C442 270 444 320 448 362 Z" />
        <path d="M368 232 C350 200 330 186 300 176" strokeWidth="12" fill="none" />
        <path d="M384 226 C380 196 372 170 360 150" strokeWidth="11" fill="none" />
        <path d="M416 226 C420 196 430 172 446 152" strokeWidth="11" fill="none" />
        <path d="M432 232 C452 204 474 190 506 182" strokeWidth="12" fill="none" />
        <path d="M400 224 L400 168" strokeWidth="10" fill="none" />
        {[
          [296, 170, 20], [280, 180, 14], [356, 142, 18], [340, 150, 12], [400, 158, 16], [452, 144, 18], [468, 152, 12], [512, 176, 20], [528, 186, 14],
        ].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y + 2} rx={r * 1.5} ry={r * 0.6} stroke="none" />
        ))}
      </g>
      {/* Herbes */}
      <g stroke="#1a1433" strokeWidth="2" strokeLinecap="round" fill="none">
        {[60, 140, 220, 560, 640, 720].map((x) => (
          <path key={x} d={`M${x} 360 l-6 -16 M${x} 360 l0 -20 M${x} 360 l6 -15`} />
        ))}
      </g>
    </>
  );
}

export default function SceneRespiration({ scene = 'lagune', niveau = 0, duree = 1, className = '' }) {
  const n = Math.max(0, Math.min(1, niveau));
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className={`size-full ${className}`} aria-hidden="true">
      {scene === 'vagues' && <Plage niveau={n} duree={duree} />}
      {scene === 'nuit' && <Plage niveau={n} duree={duree} nuit />}
      {scene === 'collines' && <Collines niveau={n} duree={duree} />}
      {scene === 'baobab' && <Baobab niveau={n} duree={duree} />}
      {(scene === 'lagune' || !ORDRE.includes(scene)) && <Lagune niveau={n} duree={duree} />}
    </svg>
  );
}
