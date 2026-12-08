import { humeurDe } from '../../lib/meteo.js';
import MeteoIcone from '../illustrations/Meteo.jsx';
import { Motif } from '../illustrations/Tissage.jsx';

const MOTIFS = ['chevrons', 'losange', 'damier', 'bandesH', 'bandesV'];

// Choisit un motif stable à partir d'un texte (identifiant d'humeur).
function motifPour(texte) {
  let h = 0;
  for (const c of texte) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MOTIFS[h % MOTIFS.length];
}

/*
 * Le carré du jour, en grand : la couleur de l'humeur tissée en motif kente,
 * qui se tisse sous les yeux au moment où on l'ajoute au tissu.
 */
export default function CarreTisse({ humeur: id, taille = 112, anime = true, icone = true, className = '' }) {
  const humeur = humeurDe(id);
  if (!humeur) return null;
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: taille, height: taille }} aria-hidden="true">
      <svg viewBox="0 0 48 48" className={`block size-full ${anime ? 'animate-tisser' : ''}`} style={{ transformOrigin: 'center' }}>
        <g style={{ clipPath: 'inset(0 round 10px)' }}>
          <Motif type={motifPour(humeur.id)} s={48} fond={humeur.couleur} trame="rgba(255,255,255,0.3)" />
        </g>
      </svg>
      {icone && (
        <span className="absolute inset-[18%] flex items-center justify-center rounded-full bg-white/90 shadow-soft">
          <MeteoIcone icone={humeur.icone} couleur={humeur.couleur} taille={Math.round(taille * 0.42)} />
        </span>
      )}
    </span>
  );
}
