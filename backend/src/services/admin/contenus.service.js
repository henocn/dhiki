import { query, withTransaction } from '../../db/pool.js';
import { HttpError, notFound } from '../../utils/http-error.js';
import { descriptionParDefaut, dureeLecture, nettoyerHtml, texteBrut } from '../../utils/rich-text.js';
import { motifRecherche, slugifier, slugUnique } from '../../utils/slug.js';
import { journaliser } from '../audit.service.js';
import { limites } from './transitions.js';

const COLONNES_ARTICLE = `
  a.id, a.slug, a.titre, a.description, a.statut, json_build_object('slug', r.slug, 'nom', r.nom) AS rubrique,
  a.duree_lecture_min AS "dureeLectureMin", a.nb_lectures AS "nbLectures", a.nb_utiles AS "nbUtiles",
  a.en_vedette AS "enVedette", a.publie_le AS "publieLe", a.cree_le AS "creeLe", a.modifie_le AS "modifieLe",
  CASE WHEN u.id IS NULL THEN NULL
       ELSE json_build_object('id', u.id, 'nom', u.nom_affiche, 'titre', u.titre_professionnel) END AS auteur`;

const FROM_ARTICLE = `
  FROM articles a
  JOIN rubriques r ON r.id = a.rubrique_id
  LEFT JOIN utilisateurs_backoffice u ON u.id = a.auteur_id`;

const FILTRES = {
  actifs: ['brouillon', 'relecture', 'publie'],
  brouillon: ['brouillon'],
  relecture: ['relecture'],
  publie: ['publie'],
  archive: ['archive'],
  toutes: ['brouillon', 'relecture', 'publie', 'archive'],
};

export const STATUTS_FILTRE_ARTICLES = Object.keys(FILTRES);

// Liste les rubriques (tous statuts) avec leurs compteurs, pour les filtres et listes déroulantes.
export async function listRubriquesAdmin() {
  const { rows } = await query(`
    SELECT r.id, r.slug, r.nom, r.statut, r.ordre, r.couleur_fond AS "couleurFond", r.couleur_trait AS "couleurTrait",
           (SELECT count(*) FROM articles a WHERE a.rubrique_id = r.id AND a.statut <> 'archive')::int AS "nbArticles",
           (SELECT count(*) FROM articles a WHERE a.rubrique_id = r.id AND a.statut = 'publie')::int AS "nbArticlesPublies",
           (SELECT count(*) FROM exercices e WHERE e.statut = 'publie' AND (e.rubrique_id = r.id OR e.config->'choix' @> jsonb_build_array(jsonb_build_object('rubrique', r.slug::text))))::int AS "nbExercices",
           (SELECT count(*) FROM temoignages t WHERE t.rubrique_id = r.id AND t.statut = 'publie')::int AS "nbTemoignages"
    FROM rubriques r
    ORDER BY r.ordre, r.nom
  `);
  return rows;
}

// Liste les articles (sans le corps) selon statut, rubrique et recherche dans le titre.
export async function listArticlesAdmin({ statut, rubrique, q, page, parPage }) {
  const params = [FILTRES[statut], rubrique ?? null, q ? motifRecherche(q) : null];
  const where = `WHERE a.statut = ANY($1::text[]) AND ($2::text IS NULL OR r.slug = $2)
                 AND ($3::text IS NULL OR sans_accents(a.titre) LIKE $3)`;
  const [liste, total] = await Promise.all([
    query(`SELECT ${COLONNES_ARTICLE} ${FROM_ARTICLE} ${where} ORDER BY a.modifie_le DESC LIMIT $4 OFFSET $5`, [
      ...params,
      ...limites({ page, parPage }),
    ]),
    query(`SELECT count(*)::int AS total ${FROM_ARTICLE} ${where}`, params),
  ]);
  return { items: liste.rows, total: total.rows[0].total };
}

// Renvoie un article (tous statuts) avec son corps HTML, ou lève 404.
export async function getArticleAdmin(id, client = { query }) {
  const { rows } = await client.query(`SELECT ${COLONNES_ARTICLE}, a.corps_html AS "corpsHtml" ${FROM_ARTICLE} WHERE a.id = $1`, [id]);
  if (!rows[0]) throw notFound('Article introuvable.');
  return rows[0];
}

// Résout l'identifiant d'une rubrique à partir de son slug (400 si elle n'existe pas).
async function idRubrique(client, slug) {
  const { rows } = await client.query('SELECT id FROM rubriques WHERE slug = $1', [slug]);
  if (!rows[0]) throw new HttpError(400, 'UNKNOWN_RUBRIQUE', 'Rubrique introuvable.', [{ champ: 'rubrique', message: 'Rubrique introuvable.' }]);
  return rows[0].id;
}

// Calcule un slug libre à partir du titre (en ignorant l'article lui-même lors d'une modification).
async function slugLibre(client, titre, idExclu = null) {
  const base = slugifier(titre);
  const { rows } = await client.query(
    "SELECT slug FROM articles WHERE (slug = $1 OR slug LIKE $1 || '-%') AND id IS DISTINCT FROM $2",
    [base, idExclu],
  );
  return slugUnique(base, rows.map((row) => row.slug));
}

// Nettoie le corps HTML et vérifie qu'il reste du texte.
function preparerCorps(corpsHtml) {
  const corps = nettoyerHtml(corpsHtml);
  if (!texteBrut(corps)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Données invalides.', [{ champ: 'corpsHtml', message: 'Le contenu de l’article est vide.' }]);
  }
  return corps;
}

// Crée un article (slug, description et durée calculés) et renvoie sa version complète.
export async function createArticle(body, utilisateurId) {
  const corps = preparerCorps(body.corpsHtml);
  return withTransaction(async (client) => {
    const rubriqueId = await idRubrique(client, body.rubrique);
    const slug = await slugLibre(client, body.titre);
    const { rows } = await client.query(
      `INSERT INTO articles (slug, rubrique_id, titre, description, duree_lecture_min, corps_html, ordre, statut, publie_le,
                             auteur_id, en_vedette)
       VALUES ($1, $2, $3, $4, $5, $6,
               (SELECT COALESCE(max(ordre), 0) + 1 FROM articles WHERE rubrique_id = $2),
               $7::text, CASE WHEN $7::text = 'publie' THEN now() END, $8, $9)
       RETURNING id`,
      [slug, rubriqueId, body.titre, body.description || descriptionParDefaut(corps), dureeLecture(corps), corps,
        body.statut ?? 'brouillon', utilisateurId, body.enVedette ?? false],
    );
    const id = rows[0].id;
    await journaliser(client, { utilisateurId, action: 'creer', entite: 'article', entiteId: id, details: { statut: body.statut ?? 'brouillon' } });
    return getArticleAdmin(id, client);
  });
}

// Remplace le contenu d'un article ; le slug ne change plus une fois l'article publié une première fois.
export async function updateArticle(id, body, utilisateurId) {
  const corps = preparerCorps(body.corpsHtml);
  return withTransaction(async (client) => {
    const actuel = await client.query('SELECT titre, publie_le FROM articles WHERE id = $1 FOR UPDATE', [id]);
    if (!actuel.rows[0]) throw notFound('Article introuvable.');
    const rubriqueId = await idRubrique(client, body.rubrique);
    const { titre, publie_le: publieLe } = actuel.rows[0];
    const slug = !publieLe && titre !== body.titre ? await slugLibre(client, body.titre, id) : null;
    await client.query(
      `UPDATE articles SET
         slug = COALESCE($2, slug), rubrique_id = $3, titre = $4, description = $5, duree_lecture_min = $6, corps_html = $7,
         statut = COALESCE($8, statut), en_vedette = COALESCE($9, en_vedette),
         publie_le = COALESCE(publie_le, CASE WHEN COALESCE($8, statut) = 'publie' THEN now() END)
       WHERE id = $1`,
      [id, slug, rubriqueId, body.titre, body.description || descriptionParDefaut(corps), dureeLecture(corps), corps,
        body.statut ?? null, body.enVedette ?? null],
    );
    await journaliser(client, { utilisateurId, action: 'modifier', entite: 'article', entiteId: id, details: body.statut ? { statut: body.statut } : {} });
    return getArticleAdmin(id, client);
  });
}

// Change rapidement le statut et/ou la mise en avant d'un article.
export async function patchArticle(id, { statut, enVedette }, utilisateurId) {
  return withTransaction(async (client) => {
    const { rowCount } = await client.query(
      `UPDATE articles SET statut = COALESCE($2, statut),
         en_vedette = CASE WHEN COALESCE($2, statut) = 'archive' THEN false ELSE COALESCE($3, en_vedette) END,
         publie_le = COALESCE(publie_le, CASE WHEN COALESCE($2, statut) = 'publie' THEN now() END)
       WHERE id = $1`,
      [id, statut ?? null, enVedette ?? null],
    );
    if (rowCount === 0) throw notFound('Article introuvable.');
    const details = Object.fromEntries(Object.entries({ statut, enVedette }).filter(([, v]) => v !== undefined));
    await journaliser(client, { utilisateurId, action: statut ? 'changer_statut' : 'modifier', entite: 'article', entiteId: id, details });
    return getArticleAdmin(id, client);
  });
}

// Archive un article (il n'est jamais supprimé physiquement).
export async function archiverArticle(id, utilisateurId) {
  return withTransaction(async (client) => {
    const { rowCount } = await client.query("UPDATE articles SET statut = 'archive', en_vedette = false WHERE id = $1", [id]);
    if (rowCount === 0) throw notFound('Article introuvable.');
    await journaliser(client, { utilisateurId, action: 'archiver', entite: 'article', entiteId: id, details: { statut: 'archive' } });
    return getArticleAdmin(id, client);
  });
}
