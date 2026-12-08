import dhiki from '../../assets/dhiki.svg';
import dhikiTete from '../../assets/dhiki-tete.svg';

/*
 * Dhiki, la mascotte de l'assistant. Les dessins et leurs animations vivent dans assets/ :
 * - dhiki.svg : le personnage entier (saute, fait un salto, danse, grimace…).
 * - dhiki-tete.svg : la tête seule, pour les avatars.
 */

// Cadre de dhiki.svg : 400 × 470. Le personnage occupe 220 de large au centre ; 90 de marge
// de chaque côté pour le salto. Les marges négatives font qu'il ne prend que sa vraie largeur.
const CADRE = { l: 400, h: 470, perso: 220 };

export function DhikiEnPied({ hauteur = 200, className = '' }) {
  const largeur = (hauteur * CADRE.l) / CADRE.h;
  const marge = -((largeur * (CADRE.l - CADRE.perso)) / CADRE.l) / 2;
  return (
    <img
      src={dhiki}
      alt=""
      width={largeur}
      height={hauteur}
      className={`max-w-none select-none ${className}`}
      style={{ marginLeft: marge, marginRight: marge }}
      draggable="false"
    />
  );
}

export function DhikiTete({ taille = 40, className = '' }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full bg-gold-tint ${className}`} style={{ width: taille, height: taille }} aria-hidden="true">
      <img src={dhikiTete} alt="" width={taille} height={taille} className="block select-none" draggable="false" />
    </span>
  );
}
