import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MYTHES } from '../../../frontend/src/content/mythes.js';
import { SECOURS } from '../../../frontend/src/content/aide.js';
import { pool, query } from './pool.js';

/*
 * Exporte les contenus publiés du site en fichiers Markdown, prêts à déposer dans la base de connaissance Dify.
 * Usage : npm run dify:exporter  →  docs/dify/connaissances/base-connaissances-dhiki.md (un seul fichier, à déposer dans Dify).
 * Chaque lecture garde son lien sur le site, pour que l'agent puisse y renvoyer.
 */

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '../../../docs/dify/connaissances');

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç' };

// Transforme le HTML d'un article en Markdown simple (titres, paragraphes, listes, gras).
function enMarkdown(html) {
  return html
    .replace(/\r\n/g, '\n')
    .replace(/<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Number(n) + 1)} ${t}\n\n`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<\/(ul|ol)>/gi, '\n\n')
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|blockquote|div|aside|figure)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITES[e] ?? m)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Coupe une lecture en passages, un par intertitre, chacun avec le titre et le lien de la lecture.
function passages(article, theme) {
  const entete = (titre) => `# ${titre}\nLien : /articles/${article.slug}\nThème : ${theme.nom}\n\n`;
  const [intro, ...sections] = enMarkdown(article.corps_html).split(/\n(?=### )/);
  return [
    entete(article.titre) + intro.trim(),
    ...sections.map((bloc) => {
      const [ligne, ...reste] = bloc.split('\n');
      return entete(`${article.titre} : ${ligne.replace(/^#+\s*/, '')}`) + reste.join('\n').trim();
    }),
  ];
}

async function exporter() {
  rmSync(SORTIE, { recursive: true, force: true });
  mkdirSync(SORTIE, { recursive: true });

  const [rubriques, articles, exercices] = await Promise.all([
    query(`SELECT id, slug, nom, introduction FROM rubriques WHERE statut = 'publie' ORDER BY ordre, nom`),
    query(`SELECT slug, titre, corps_html, rubrique_id FROM articles WHERE statut = 'publie' ORDER BY ordre, titre`),
    query(`SELECT slug, titre, type, meta, description, config, rubrique_id FROM exercices WHERE statut = 'publie' ORDER BY ordre, titre`),
  ]);
  const themeDe = (id) => rubriques.rows.find((r) => r.id === id);

  // Une seule base, un passage par titre « # » : Dify la découpe sur « \n# » (même réglage que la Semaine de l'industrie).
  const entrees = [
    `# Ce qu'est Dhiki
Dhiki est une plateforme gratuite et anonyme de bien-être mental pour les jeunes de 12 à 25 ans au Togo, née à Lomé. Les réponses aux questions sont écrites par des psychologues. Dhiki ne remplace pas une consultation ni les services d'urgence.`,
    `# En cas de danger immédiat
${SECOURS.map((s) => `- ${s.nom} : ${s.numero}`).join('\n')}
- Sur le site, le bouton « Urgence » en haut de chaque page ouvre une fenêtre pour joindre tout de suite une personne : quelqu'un que l'on connaît (Dhiki l'appelle avec tact) ou un·e professionnel·le.
- Page Trouver de l'aide : /aide`,
    `# Les pages du site
- Faire le point (2 minutes, quelques questions pour y voir plus clair) : /faire-le-point
- Poser une question à un·e psychologue, gratuitement et sans donner son nom : /questions. En public (visible par tous après relecture) ou en privé (avec un compte, la réponse arrive dans Mon espace). Réponse en général sous 48 h.
- Aider un·e proche qui va mal (quoi dire, quoi éviter) : /aider-un-proche
- Explorer les thèmes et les lectures : /explorer
- Tous les outils : /outils
- Mon espace (météo intérieure, écrits, favoris ; gardés sur le téléphone, ou dans un compte facultatif) : /mon-espace
- Naviguer en sécurité (sortie rapide, effacer ses traces) : /aide`,
    ...rubriques.rows.map((r) => {
      const outils = exercices.rows.filter((e) => e.rubrique_id === r.id);
      const lectures = articles.rows.filter((a) => a.rubrique_id === r.id);
      return [
        `# Thème : ${r.nom}`,
        `Lien : /rubriques/${r.slug}`,
        '',
        enMarkdown(r.introduction),
        lectures.length ? `\nLectures : ${lectures.map((a) => `${a.titre} (/articles/${a.slug})`).join(' ; ')}.` : '',
        outils.length ? `Outils liés : ${outils.map((e) => `${e.titre} (/exercices/${e.slug})`).join(' ; ')}.` : '',
      ].filter((l) => l !== null).join('\n');
    }),
    ...exercices.rows.map((e) => {
      const choix = Array.isArray(e.config?.choix) ? e.config.choix : [];
      const theme = themeDe(e.rubrique_id);
      return [
        `# Outil : ${e.titre}`,
        `Lien : /exercices/${e.slug}`,
        theme ? `Thème : ${theme.nom}` : '',
        e.meta ? `Durée : ${e.meta}` : '',
        e.description ? `\n${e.description}` : '',
        choix.length ? `\nVariantes :\n${choix.map((c) => `- ${c.titre ?? c.libelle} : /exercices/${e.slug}?choix=${c.id}`).join('\n')}` : '',
      ].filter(Boolean).join('\n');
    }),
    ...MYTHES.map((m) => `# Idée reçue : « ${m.affirmation} »\n${m.reponse === 'realite' ? 'Réalité.' : 'Mythe.'} ${m.explication}`),
    ...articles.rows.flatMap((a) => passages(a, themeDe(a.rubrique_id))),
  ];

  const nom = 'base-connaissances-dhiki.md';
  writeFileSync(join(SORTIE, nom), `${entrees.map((e) => e.trim()).join('\n\n')}\n`, 'utf8');
  console.log(`${nom} : ${entrees.length} passages (${rubriques.rows.length} thèmes, ${articles.rows.length} lectures, ${exercices.rows.length} outils, ${MYTHES.length} idées reçues).`);
}

exporter()
  .catch((error) => {
    console.error('Export impossible :', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
