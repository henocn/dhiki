import { query } from '../db/pool.js';
import { motifRecherche } from '../utils/slug.js';

const TRIS_ARTICLES = {
  recents: 'a.publie_le DESC NULLS LAST, a.id DESC',
  populaires: 'a.nb_lectures DESC, a.nb_utiles DESC, a.publie_le DESC NULLS LAST',
  vedette: 'a.publie_le DESC NULLS LAST, a.id DESC',
};

// Liste les rubriques publiées avec le nombre d'articles et d'exercices publiés.
export async function listRubriques() {
  const { rows } = await query(`
    SELECT r.slug, r.nom, r.introduction, r.accroche, r.image_url AS "imageUrl",
           r.couleur_fond AS "couleurFond", r.couleur_trait AS "couleurTrait", r.icone_svg AS "iconeSvg",
           (SELECT count(*) FROM articles a WHERE a.rubrique_id = r.id AND a.statut = 'publie')::int AS "nbArticles",
           (SELECT count(*) FROM exercices e WHERE e.statut = 'publie' AND (e.rubrique_id = r.id OR e.config->'choix' @> jsonb_build_array(jsonb_build_object('rubrique', r.slug::text))))::int AS "nbExercices"
    FROM rubriques r
    WHERE r.statut = 'publie'
    ORDER BY r.ordre, r.nom
  `);
  return rows;
}

// Renvoie une rubrique publiée avec ses articles, exercices et témoignages publiés, ou null.
export async function getRubrique(slug) {
  const { rows } = await query(
    `SELECT r.id, r.slug, r.nom, r.introduction, r.accroche, r.image_url AS "imageUrl",
            r.couleur_fond AS "couleurFond", r.couleur_trait AS "couleurTrait", r.icone_svg AS "iconeSvg"
     FROM rubriques r
     WHERE r.slug = $1 AND r.statut = 'publie'`,
    [slug],
  );
  const rubrique = rows[0];
  if (!rubrique) return null;

  const [articles, exercices, temoignages] = await Promise.all([
    query(
      `SELECT a.slug, a.titre, a.description, a.duree_lecture_min AS "dureeLectureMin", a.nb_lectures AS "nbLectures",
              a.publie_le AS "publieLe",
              CASE WHEN u.id IS NULL THEN NULL
                   ELSE json_build_object('nom', u.nom_affiche, 'titre', u.titre_professionnel) END AS auteur
       FROM articles a
       LEFT JOIN utilisateurs_backoffice u ON u.id = a.auteur_id
       WHERE a.rubrique_id = $1 AND a.statut = 'publie'
       ORDER BY a.ordre, a.titre`,
      [rubrique.id],
    ),
    // Un outil à choix (Respirer, Journal) apparaît aussi dans les thèmes de ses choix, ouvert sur le bon.
    query(
      `SELECT e.slug, e.type, e.titre, e.meta, e.description,
              (SELECT c->>'id' FROM jsonb_array_elements(COALESCE(e.config->'choix', '[]'::jsonb)) c WHERE c->>'rubrique' = $2 LIMIT 1) AS choix
       FROM exercices e
       WHERE e.statut = 'publie' AND (e.rubrique_id = $1 OR e.config->'choix' @> jsonb_build_array(jsonb_build_object('rubrique', $2::text)))
       ORDER BY e.ordre, e.titre`,
      [rubrique.id, rubrique.slug],
    ),
    query(
      `SELECT citation, auteur_libelle AS "auteurLibelle"
       FROM temoignages WHERE rubrique_id = $1 AND statut = 'publie' ORDER BY ordre`,
      [rubrique.id],
    ),
  ]);

  const { id: _id, ...publicRubrique } = rubrique;
  return { ...publicRubrique, articles: articles.rows, exercices: exercices.rows, temoignages: temoignages.rows };
}

// Renvoie un article publié et sa rubrique, ou null.
export async function getArticle(slug) {
  const { rows } = await query(
    `SELECT a.slug, a.titre, a.description, a.duree_lecture_min AS "dureeLectureMin", a.corps_html AS "corpsHtml",
            a.nb_lectures AS "nbLectures", a.nb_utiles AS "nbUtiles", a.en_vedette AS "enVedette", a.publie_le AS "publieLe",
            json_build_object('slug', r.slug, 'nom', r.nom) AS rubrique,
            CASE WHEN u.id IS NULL THEN NULL
                 ELSE json_build_object('nom', u.nom_affiche, 'titre', u.titre_professionnel) END AS auteur
     FROM articles a
     JOIN rubriques r ON r.id = a.rubrique_id
     LEFT JOIN utilisateurs_backoffice u ON u.id = a.auteur_id
     WHERE a.slug = $1 AND a.statut = 'publie' AND r.statut = 'publie'`,
    [slug],
  );
  return rows[0] ?? null;
}

// Renvoie un exercice publié avec sa configuration, ou null.
export async function getExercice(slug) {
  const { rows } = await query(
    `SELECT e.slug, e.type, e.titre, e.meta, e.description, e.config,
            CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('slug', r.slug, 'nom', r.nom) END AS rubrique
     FROM exercices e
     LEFT JOIN rubriques r ON r.id = e.rubrique_id
     WHERE e.slug = $1 AND e.statut = 'publie'`,
    [slug],
  );
  return rows[0] ?? null;
}

// Liste les contacts d'urgence actifs et vérifiés d'un pays.
export async function listContactsUrgence(codePays) {
  const { rows } = await query(
    `SELECT id, ville, nom, description, telephone, lien
     FROM contacts_urgence
     WHERE code_pays = $1 AND actif AND verifie
     ORDER BY ordre, nom`,
    [codePays],
  );
  return rows;
}

// Liste des articles publiés pour l'accueil : récents, populaires ou mis en avant.
export async function listArticles({ limit, tri }) {
  const { rows } = await query(
    `SELECT a.slug, a.titre, a.description, a.duree_lecture_min AS "dureeLectureMin", a.nb_lectures AS "nbLectures",
            a.nb_utiles AS "nbUtiles", a.en_vedette AS "enVedette", a.publie_le AS "publieLe",
            json_build_object('slug', r.slug, 'nom', r.nom, 'couleurFond', r.couleur_fond) AS rubrique,
            CASE WHEN u.id IS NULL THEN NULL
                 ELSE json_build_object('nom', u.nom_affiche, 'titre', u.titre_professionnel) END AS auteur
     FROM articles a
     JOIN rubriques r ON r.id = a.rubrique_id
     LEFT JOIN utilisateurs_backoffice u ON u.id = a.auteur_id
     WHERE a.statut = 'publie' AND r.statut = 'publie' AND ($2::boolean IS FALSE OR a.en_vedette)
     ORDER BY ${TRIS_ARTICLES[tri]}
     LIMIT $1`,
    [limit, tri === 'vedette'],
  );
  return rows;
}

// Incrémente le compteur de lectures ou de « utile » d'un article publié et renvoie les compteurs, ou null.
export async function incrementerCompteurArticle(slug, compteur) {
  const colonne = compteur === 'utile' ? 'nb_utiles' : 'nb_lectures';
  const { rows } = await query(
    `UPDATE articles a SET ${colonne} = a.${colonne} + 1
     FROM rubriques r
     WHERE a.slug = $1 AND a.statut = 'publie' AND r.id = a.rubrique_id AND r.statut = 'publie'
     RETURNING a.nb_lectures AS "nbLectures", a.nb_utiles AS "nbUtiles"`,
    [slug],
  );
  return rows[0] ?? null;
}

// Liste tous les exercices publiés avec leur rubrique éventuelle.
export async function listExercices() {
  const { rows } = await query(
    `SELECT e.slug, e.type, e.titre, e.meta, e.description,
            CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('slug', r.slug, 'nom', r.nom) END AS rubrique
     FROM exercices e
     LEFT JOIN rubriques r ON r.id = e.rubrique_id
     WHERE e.statut = 'publie' AND (r.id IS NULL OR r.statut = 'publie')
     ORDER BY r.ordre NULLS LAST, e.ordre, e.titre`,
  );
  return rows;
}

// Recherche insensible aux accents dans les rubriques, articles et exercices publiés (8 résultats max par type).
export async function rechercher(texte) {
  const motif = motifRecherche(texte);
  const [rubriques, articles, exercices] = await Promise.all([
    query(
      `SELECT r.slug, r.nom FROM rubriques r
       WHERE r.statut = 'publie' AND (sans_accents(r.nom) LIKE $1 OR sans_accents(r.introduction) LIKE $1)
       ORDER BY (sans_accents(r.nom) LIKE $1) DESC, r.ordre
       LIMIT 8`,
      [motif],
    ),
    query(
      `SELECT a.slug, a.titre, a.description, json_build_object('slug', r.slug, 'nom', r.nom) AS rubrique
       FROM articles a
       JOIN rubriques r ON r.id = a.rubrique_id
       WHERE a.statut = 'publie' AND r.statut = 'publie'
         AND (sans_accents(a.titre) LIKE $1 OR sans_accents(COALESCE(a.description, '')) LIKE $1)
       ORDER BY (sans_accents(a.titre) LIKE $1) DESC, a.nb_lectures DESC
       LIMIT 8`,
      [motif],
    ),
    query(
      `SELECT e.slug, e.titre, e.type, e.meta
       FROM exercices e
       LEFT JOIN rubriques r ON r.id = e.rubrique_id
       WHERE e.statut = 'publie' AND (r.id IS NULL OR r.statut = 'publie')
         AND (sans_accents(e.titre) LIKE $1 OR sans_accents(COALESCE(e.description, '')) LIKE $1)
       ORDER BY (sans_accents(e.titre) LIKE $1) DESC, e.ordre
       LIMIT 8`,
      [motif],
    ),
  ]);
  return { rubriques: rubriques.rows, articles: articles.rows, exercices: exercices.rows };
}
