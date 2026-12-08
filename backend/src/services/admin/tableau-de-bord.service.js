import { query } from '../../db/pool.js';
import { aPermission, PERMISSION_PAR_ENTITE, PERMISSIONS } from '../../config/permissions.js';

const FUSEAU = 'Africa/Lome';

// Exécute une requête de comptage seulement si la permission est accordée (null sinon).
async function compterSi(autorise, sql, params = []) {
  if (!autorise) return null;
  const { rows } = await query(sql, params);
  return rows[0].n;
}

// Construit le tableau de bord : tâches à faire, chiffres clés, activité récente et courbe sur 14 jours, filtrés par rôle.
export async function getTableauDeBord(role) {
  const peut = (permission) => aPermission(role, permission);
  const qp = peut(PERMISSIONS.QUESTIONS_PUBLIQUES);
  const qc = peut(PERMISSIONS.QUESTIONS_CONFIDENTIELLES);
  const urg = peut(PERMISSIONS.URGENCES);
  const art = peut(PERMISSIONS.ARTICLES);
  const tem = peut(PERMISSIONS.TEMOIGNAGES);

  // Somme des questions publiques et/ou confidentielles visibles par le rôle, selon une condition SQL commune.
  const sommeQuestions = (condition) =>
    compterSi(
      qp || qc,
      `SELECT (CASE WHEN $1 THEN (SELECT count(*) FROM questions_publiques WHERE ${condition}) ELSE 0 END
             + CASE WHEN $2 THEN (SELECT count(*) FROM questions_confidentielles WHERE ${condition}) ELSE 0 END)::int AS n`,
      [qp, qc],
    );

  const entitesVisibles = Object.entries(PERMISSION_PAR_ENTITE)
    .filter(([, permission]) => peut(permission))
    .map(([entite]) => entite);

  const [
    questionsPubliquesAModerer,
    questionsConfidentiellesSansReponse,
    plusAncienneConfidentielleHeures,
    urgencesNouvelles,
    temoignagesAModerer,
    questionsRecues7j,
    reponsesEnvoyees7j,
    articlesPublies,
    lecturesTotales,
    activite,
    courbe,
  ] = await Promise.all([
    compterSi(qp, "SELECT count(*)::int AS n FROM questions_publiques WHERE statut = 'en_attente'"),
    compterSi(
      qc,
      "SELECT count(*)::int AS n FROM questions_confidentielles WHERE statut IN ('en_attente', 'attribuee') AND expire_le > now()",
    ),
    compterSi(
      qc,
      `SELECT floor(extract(epoch FROM (now() - min(cree_le))) / 3600)::int AS n
       FROM questions_confidentielles WHERE statut IN ('en_attente', 'attribuee') AND expire_le > now()`,
    ),
    compterSi(urg, "SELECT count(*)::int AS n FROM demandes_urgence WHERE statut = 'nouvelle' AND expire_le > now()"),
    compterSi(tem, "SELECT count(*)::int AS n FROM temoignages WHERE statut IN ('brouillon', 'relecture')"),
    sommeQuestions("cree_le > now() - interval '7 days'"),
    sommeQuestions("repondu_le > now() - interval '7 days'"),
    compterSi(art, "SELECT count(*)::int AS n FROM articles WHERE statut = 'publie'"),
    compterSi(art, "SELECT COALESCE(sum(nb_lectures), 0)::int AS n FROM articles WHERE statut = 'publie'"),
    query(
      `SELECT j.action, j.entite, j.entite_id AS "entiteId", u.nom_affiche AS auteur, j.cree_le AS "creeLe"
       FROM journal_audit j
       LEFT JOIN utilisateurs_backoffice u ON u.id = j.utilisateur_id
       WHERE j.entite = ANY($1::text[])
       ORDER BY j.cree_le DESC
       LIMIT 12`,
      [entitesVisibles],
    ),
    query(
      `WITH jours AS (
         SELECT generate_series((now() AT TIME ZONE $1)::date - 13, (now() AT TIME ZONE $1)::date, interval '1 day')::date AS jour
       )
       SELECT to_char(j.jour, 'YYYY-MM-DD') AS jour,
              CASE WHEN $2 OR $3 THEN (
                (CASE WHEN $2 THEN (SELECT count(*) FROM questions_publiques q WHERE (q.cree_le AT TIME ZONE $1)::date = j.jour) ELSE 0 END)
                + (CASE WHEN $3 THEN (SELECT count(*) FROM questions_confidentielles q WHERE (q.cree_le AT TIME ZONE $1)::date = j.jour) ELSE 0 END)
              )::int END AS questions,
              CASE WHEN $4 THEN (SELECT count(*) FROM demandes_urgence d WHERE (d.cree_le AT TIME ZONE $1)::date = j.jour)::int END AS urgences
       FROM jours j
       ORDER BY j.jour`,
      [FUSEAU, qp, qc, urg],
    ),
  ]);

  return {
    aFaire: {
      questionsPubliquesAModerer,
      questionsConfidentiellesSansReponse,
      plusAncienneConfidentielleHeures,
      urgencesNouvelles,
      temoignagesAModerer,
    },
    chiffres: { questionsRecues7j, reponsesEnvoyees7j, articlesPublies, lecturesTotales },
    activite: activite.rows,
    courbe: courbe.rows,
  };
}
