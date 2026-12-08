import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);

const PARAMETRES = { N: 32768, r: 8, p: 1 };
const LONGUEUR_CLE = 64;
const LONGUEUR_SEL = 16;
const ALPHABET_TEMPORAIRE = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Dérive la clé scrypt d'un mot de passe avec un sel et des paramètres donnés.
function deriver(motDePasse, sel, { N, r, p }, longueur) {
  return scrypt(motDePasse.normalize('NFKC'), sel, longueur, { N, r, p, maxmem: 256 * N * r });
}

// Hache un mot de passe au format scrypt$N$r$p$selB64$hashB64.
export async function hacherMotDePasse(motDePasse) {
  const sel = crypto.randomBytes(LONGUEUR_SEL);
  const cle = await deriver(motDePasse, sel, PARAMETRES, LONGUEUR_CLE);
  const { N, r, p } = PARAMETRES;
  return `scrypt$${N}$${r}$${p}$${sel.toString('base64')}$${cle.toString('base64')}`;
}

// Vérifie un mot de passe contre une empreinte stockée (comparaison à temps constant, false si format invalide).
export async function verifierMotDePasse(motDePasse, empreinte) {
  const parties = String(empreinte ?? '').split('$');
  if (parties.length !== 6 || parties[0] !== 'scrypt') return false;
  const [N, r, p] = parties.slice(1, 4).map(Number);
  if (![N, r, p].every(Number.isSafeInteger) || N < 2 || N > 2 ** 20 || r < 1 || r > 32 || p < 1 || p > 16) return false;
  const sel = Buffer.from(parties[4], 'base64');
  const attendu = Buffer.from(parties[5], 'base64');
  if (sel.length === 0 || attendu.length === 0) return false;
  try {
    const cle = await deriver(motDePasse, sel, { N, r, p }, attendu.length);
    return crypto.timingSafeEqual(cle, attendu);
  } catch {
    return false;
  }
}

// Génère un mot de passe temporaire robuste (20 caractères sans ambiguïté, ~115 bits) en groupes de 5.
export function genererMotDePasseTemporaire() {
  let brut = '';
  for (let i = 0; i < 20; i++) brut += ALPHABET_TEMPORAIRE[crypto.randomInt(ALPHABET_TEMPORAIRE.length)];
  return brut.match(/.{5}/g).join('-');
}
