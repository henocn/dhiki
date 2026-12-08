const LONGUEUR_MAX = 80;

// Met un texte en minuscules sans accents ni ligatures (même règle que la fonction SQL sans_accents).
export function sansAccents(texte) {
  return String(texte ?? '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/’/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Transforme un titre en slug d'URL : minuscules, sans accents, mots séparés par des tirets.
export function slugifier(texte, secours = 'article') {
  const slug = sansAccents(texte)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) return secours;
  if (slug.length <= LONGUEUR_MAX) return slug;
  const coupe = slug.slice(0, LONGUEUR_MAX);
  const dernierTiret = coupe.lastIndexOf('-');
  return (dernierTiret > 20 ? coupe.slice(0, dernierTiret) : coupe).replace(/-+$/, '');
}

// Renvoie le premier slug libre parmi base, base-2, base-3… compte tenu des slugs déjà pris.
export function slugUnique(base, existants) {
  const pris = new Set(existants);
  if (!pris.has(base)) return base;
  let n = 2;
  while (pris.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

// Prépare un motif LIKE « contient » à comparer à sans_accents(colonne), en neutralisant les jokers saisis.
export function motifRecherche(texte) {
  return `%${sansAccents(texte).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
