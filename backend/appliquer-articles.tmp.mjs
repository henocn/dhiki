// Script temporaire : enregistre les articles réécrits (dossier out/) dans la base et dans seed-data/articles.json.
import fs from 'node:fs';
import { query, pool } from './src/db/pool.js';
import { dureeLecture, nettoyerHtml } from './src/utils/rich-text.js';

const dossier = 'C:/Users/PROBOOK 640 G8/AppData/Local/Temp/claude/s/905914481701/scratchpad/articles/out';
const fichierSeed = 'src/db/seed-data/articles.json';
const brut = fs.readFileSync(fichierSeed, 'utf8');
const crlf = brut.includes('\r\n');
const seed = JSON.parse(brut);
const fichiers = fs.readdirSync(dossier).filter((f) => f.endsWith('.json'));
for (const f of fichiers) {
  const a = JSON.parse(fs.readFileSync(`${dossier}/${f}`, 'utf8'));
  const corps = nettoyerHtml(a.corpsHtml);
  const duree = dureeLecture(corps);
  const r = await query('UPDATE articles SET corps_html = $2, description = $3, duree_lecture_min = $4 WHERE slug = $1', [a.slug, corps, a.description, duree]);
  const s = seed.find((x) => x.slug === a.slug);
  if (s) Object.assign(s, { description: a.description, dureeLectureMin: duree, corpsHtml: corps });
  console.log(`${r.rowCount ? 'base OK' : 'ABSENT en base'}  ${s ? 'seed OK' : 'ABSENT du seed'}  ${a.slug}  ${duree} min`);
}
let out = JSON.stringify(seed, null, 2) + '\n';
if (crlf) out = out.replace(/\n/g, '\r\n');
fs.writeFileSync(fichierSeed, out);
await pool.end();
