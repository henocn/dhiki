import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { hacherMotDePasse } from '../utils/mot-de-passe.js';
import { descriptionParDefaut, dureeLecture, nettoyerHtml } from '../utils/rich-text.js';
import { pool, withTransaction } from './pool.js';

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed-data');

const ARTICLES_EN_VEDETTE = ['anxiete-ecole', 'confiance-reseaux', 'emotions-tristesse'];
const ADMIN_DEV = { email: 'admin@dhiki.local', motDePasse: 'dhiki-admin-2026', nom: 'Afi Mensah', titre: 'Directrice' };

// Clause ON CONFLICT : mise à jour (développement ou --forcer) ou aucune modification des lignes existantes.
function surConflit(ecraser, miseAJour) {
  return ecraser ? `ON CONFLICT (slug) DO UPDATE SET ${miseAJour}` : 'ON CONFLICT (slug) DO NOTHING';
}

// Lit un fichier JSON du dossier seed-data.
async function readData(file) {
  return JSON.parse(await fs.readFile(path.join(dataDir, file), 'utf8'));
}

// Insère (et met à jour si ecraser) les rubriques puis renvoie la correspondance slug → id.
async function seedRubriques(client, rubriques, ecraser) {
  for (const r of rubriques) {
    await client.query(
      `INSERT INTO rubriques (slug, nom, introduction, accroche, image_url, couleur_fond, couleur_trait, icone_svg, ordre, statut)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'publie')
       ${surConflit(
         ecraser,
         `nom = EXCLUDED.nom, introduction = EXCLUDED.introduction, accroche = EXCLUDED.accroche,
          image_url = COALESCE(EXCLUDED.image_url, rubriques.image_url), couleur_fond = EXCLUDED.couleur_fond,
          couleur_trait = EXCLUDED.couleur_trait, icone_svg = EXCLUDED.icone_svg, ordre = EXCLUDED.ordre`,
       )}`,
      [r.slug, r.nom, r.introduction, r.accroche ?? null, r.image ?? null, r.couleurFond, r.couleurTrait, r.iconeSvg, r.ordre],
    );
  }
  const { rows } = await client.query('SELECT id, slug FROM rubriques');
  return new Map(rows.map((row) => [row.slug, row.id]));
}

// Insère (et met à jour si ecraser) les articles rattachés à leur rubrique.
async function seedArticles(client, articles, rubriqueIds, ecraser) {
  for (const a of articles) {
    const corps = nettoyerHtml(a.corpsHtml);
    await client.query(
      `INSERT INTO articles (slug, rubrique_id, titre, description, duree_lecture_min, corps_html, ordre, statut, publie_le)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'publie', now())
       ${surConflit(
         ecraser,
         `rubrique_id = EXCLUDED.rubrique_id, titre = EXCLUDED.titre, description = EXCLUDED.description,
          duree_lecture_min = EXCLUDED.duree_lecture_min, corps_html = EXCLUDED.corps_html, ordre = EXCLUDED.ordre`,
       )}`,
      [
        a.slug,
        rubriqueIds.get(a.rubrique),
        a.titre,
        a.description ?? descriptionParDefaut(corps),
        a.dureeLectureMin ?? dureeLecture(corps),
        corps,
        a.ordre,
      ],
    );
  }
}

// Insère (et met à jour si ecraser) les exercices et leur configuration.
async function seedExercices(client, exercices, rubriqueIds, ecraser) {
  for (const e of exercices) {
    await client.query(
      `INSERT INTO exercices (slug, rubrique_id, type, titre, meta, description, config, ordre, statut)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'publie')
       ${surConflit(
         ecraser,
         `rubrique_id = EXCLUDED.rubrique_id, type = EXCLUDED.type, titre = EXCLUDED.titre, meta = EXCLUDED.meta,
          description = EXCLUDED.description, config = EXCLUDED.config, ordre = EXCLUDED.ordre`,
       )}`,
      [e.slug, e.rubrique ? rubriqueIds.get(e.rubrique) : null, e.type, e.titre, e.meta, e.description, e.config, e.ordre],
    );
  }
}

// Ajoute les témoignages d'exemple absents (si ecraser, remplace les exemples non vérifiés ; visiteurs jamais touchés).
async function seedTemoignages(client, temoignages, rubriqueIds, ecraser) {
  if (ecraser) await client.query("DELETE FROM temoignages WHERE origine = 'equipe' AND consentement_verifie = false");
  for (const t of temoignages) {
    await client.query(
      `INSERT INTO temoignages (rubrique_id, citation, auteur_libelle, ordre, statut)
       SELECT $1, $2, $3, $4, 'publie'
       WHERE NOT EXISTS (SELECT 1 FROM temoignages WHERE rubrique_id = $1 AND citation = $2)`,
      [rubriqueIds.get(t.rubrique), t.citation, t.auteurLibelle, t.ordre],
    );
  }
}

// Ajoute les contacts absents (même pays + nom) ; si ecraser, met à jour les non vérifiés ; jamais de suppression.
async function seedContactsUrgence(client, contacts, ecraser) {
  for (const c of contacts) {
    const valeurs = [c.codePays, c.ville, c.nom, c.description, c.telephone, c.verifie, c.ordre];
    if (ecraser) {
      await client.query(
        `UPDATE contacts_urgence SET ville = $2, description = $4, telephone = $5, verifie = $6, ordre = $7,
           verifie_le = CASE WHEN $6 THEN now() END
         WHERE code_pays = $1 AND nom = $3 AND verifie = false`,
        valeurs,
      );
    }
    await client.query(
      `INSERT INTO contacts_urgence (code_pays, ville, nom, description, telephone, verifie, ordre, verifie_le)
       SELECT $1, $2, $3, $4, $5, $6, $7, CASE WHEN $6 THEN now() END
       WHERE NOT EXISTS (SELECT 1 FROM contacts_urgence WHERE code_pays = $1 AND nom = $3)`,
      valeurs,
    );
  }
}

// Met en avant quelques articles sur l'accueil (développement uniquement).
async function seedArticlesEnVedette(client) {
  await client.query('UPDATE articles SET en_vedette = (slug = ANY($1::text[]))', [ARTICLES_EN_VEDETTE]);
}

// Crée le compte administrateur de développement s'il n'existe pas (jamais en production).
async function seedAdminDev(client) {
  const { rowCount } = await client.query(
    `INSERT INTO utilisateurs_backoffice (email, nom_affiche, titre_professionnel, role, mot_de_passe_hash)
     VALUES ($1, $2, $3, 'admin', $4)
     ON CONFLICT (lower(email)) DO NOTHING`,
    [ADMIN_DEV.email, ADMIN_DEV.nom, ADMIN_DEV.titre, await hacherMotDePasse(ADMIN_DEV.motDePasse)],
  );
  return rowCount > 0;
}

// Charge les contenus du prototype (--production : sans écraser l'existant, sauf avec --forcer).
async function seed() {
  const production = process.argv.includes('--production');
  const forcer = process.argv.includes('--forcer');
  if (env.NODE_ENV === 'production' && !production) {
    throw new Error('En production, lancer le seed explicitement : npm run db:seed -- --production [--forcer]');
  }
  const ecraser = !production || forcer;
  const developpement = env.NODE_ENV === 'development' && !production;

  const [rubriques, articles, exercices, temoignages, contacts] = await Promise.all([
    readData('rubriques.json'),
    readData('articles.json'),
    readData('exercices.json'),
    readData('temoignages.json'),
    readData('contacts-urgence.json'),
  ]);

  const adminCree = await withTransaction(async (client) => {
    const rubriqueIds = await seedRubriques(client, rubriques, ecraser);
    await seedArticles(client, articles, rubriqueIds, ecraser);
    await seedExercices(client, exercices, rubriqueIds, ecraser);
    await seedTemoignages(client, temoignages, rubriqueIds, ecraser);
    await seedContactsUrgence(client, contacts, ecraser);
    if (!developpement) return false;
    await seedArticlesEnVedette(client);
    return seedAdminDev(client);
  });

  console.log(
    `Seed terminé : ${rubriques.length} rubriques, ${articles.length} articles, ` +
      `${exercices.length} exercices, ${temoignages.length} témoignages, ${contacts.length} contact(s) d'urgence` +
      (ecraser ? ' (lignes existantes mises à jour).' : ' (lignes existantes conservées).'),
  );
  if (developpement) {
    console.log(
      `Compte admin de développement ${adminCree ? 'créé' : 'déjà présent'} : ${ADMIN_DEV.email} / ${ADMIN_DEV.motDePasse}`,
    );
  }
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
