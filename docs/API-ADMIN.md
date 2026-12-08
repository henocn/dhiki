# API du back-office DHIKI (et nouveaux endpoints publics)

Ce document est le **contrat** entre l'API (`backend/`) et l'interface d'administration (section `/admin` du frontend React). Tous les noms de champs ci-dessous sont exacts (camelCase côté JSON).

- Base : `/api` (même origine ; en développement, Vite proxifie `/api` vers `http://localhost:4000`).
- Back-office : tout est sous `/api/admin/…`.
- Dates : chaînes ISO 8601 UTC (`"2026-12-08T10:30:05.382Z"`), sauf `courbe[].jour` (`"YYYY-MM-DD"`, jour calendaire à Lomé).

---

## 1. Conventions

### Réponses

```json
{ "data": … }
```

Listes paginées :

```json
{ "data": [ … ], "meta": { "page": 1, "parPage": 20, "total": 57 } }
```

Paramètres de pagination (query) : `page` (≥ 1, défaut 1), `parPage` (1 à 100, défaut 20).

### Erreurs

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Données invalides.", "details": [ { "champ": "reponse", "message": "…" } ] } }
```

`details` est absent quand il n'y a rien à détailler. Pour `VALIDATION_ERROR`, c'est un tableau `{ champ, message }` (`champ` = chemin du champ, ex. `"nouveau"`, `"citation"`, `""` pour une règle globale). Pour `INVALID_TRANSITION`, c'est un objet `{ statutActuel, statutsPermis }`.

| HTTP | `code` | Quand |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Corps, query ou paramètre d'URL invalide (un `:id` mal formé donne aussi 400). |
| 400 | `INVALID_JSON` | Corps non JSON. |
| 400 | `INVALID_PASSWORD` | Changement de mot de passe : mot de passe actuel incorrect. |
| 400 | `UNKNOWN_RUBRIQUE` | Article : le slug de rubrique n'existe pas (`details[0].champ = "rubrique"`). |
| 400 | `INVALID_ASSIGNEE` | Attribution d'une question confidentielle à un compte inactif ou non autorisé. |
| 400 | `SELF_ACTION_FORBIDDEN` | Un admin tente de se désactiver, de changer son propre rôle ou de réinitialiser son propre mot de passe. |
| 401 | `UNAUTHENTICATED` | Pas de session valide (cookie absent, expiré, compte désactivé). → rediriger vers `/admin/connexion`. |
| 401 | `INVALID_CREDENTIALS` | Connexion refusée (message générique, quelle que soit la cause). |
| 403 | `CSRF` | Requête non-GET sans l'en-tête `X-Requested-With: dhiki`. |
| 403 | `PASSWORD_CHANGE_REQUIRED` | Le compte a un mot de passe temporaire : seul `/api/admin/auth/*` est accessible. → afficher l'écran de changement de mot de passe. |
| 403 | `FORBIDDEN` | Rôle sans la permission requise. |
| 404 | `NOT_FOUND` | Ressource ou route inconnue. |
| 409 | `INVALID_TRANSITION` | Action impossible depuis le statut courant (ex. publier une question déjà publiée). |
| 409 | `EMAIL_TAKEN` | Création d'un compte avec un email déjà utilisé (insensible à la casse). |
| 413 | `PAYLOAD_TOO_LARGE` | Corps > 300 ko (back-office) ou > 20 ko (public). |
| 429 | `TOO_MANY_REQUESTS` | Limite de débit atteinte. |
| 500 | `INTERNAL_ERROR` | Erreur serveur (aucun détail exposé). |

### Limites de débit

- `/api/admin/**` : 1000 requêtes / 15 min / IP (les routes admin ne comptent pas dans la limite publique de 300 / 15 min).
- `POST /api/admin/auth/connexion` : 10 tentatives / 15 min / IP.
- `POST /api/articles/:slug/lu` et `/utile` : 60 / heure / IP pour chacun.

---

## 2. Authentification, cookie et CSRF

### Cookie de session

- Nom : `dhiki_admin` — `HttpOnly`, `SameSite=Strict`, `Path=/api`, `Secure` en production, durée 14 jours.
- Renouvellement glissant : à chaque requête authentifiée, si la dernière prolongation date de plus d'une heure, la session est prolongée de 14 jours et le cookie est renvoyé.
- Le jeton (32 octets aléatoires, base64url) n'est jamais stocké : la base ne garde que son SHA-256 (`sessions_admin.id`).
- Le JavaScript ne peut pas lire le cookie : pour savoir si l'on est connecté, appeler `GET /api/admin/auth/moi`.
- Côté `fetch` : `credentials: 'same-origin'` (défaut) suffit en même origine ; utiliser `credentials: 'include'` si l'API est appelée depuis une autre origine autorisée (CORS `credentials: true` pour `FRONTEND_ORIGIN`, `BACKOFFICE_ORIGIN`, `ADMIN_ORIGIN`).

### CSRF

Toute requête **non-GET** (POST, PUT, PATCH, DELETE) sous `/api/admin` — y compris la connexion et la déconnexion — doit porter l'en-tête :

```
X-Requested-With: dhiki
```

Sinon : `403 CSRF`. Conseil : l'ajouter systématiquement dans le client HTTP de l'admin, avec `Content-Type: application/json`.

### Mot de passe temporaire

Un compte créé par la CLI, par un admin, ou réinitialisé a `motDePasseAChanger: true`. Tant que c'est le cas, toutes les routes hors `/api/admin/auth/*` répondent `403 PASSWORD_CHANGE_REQUIRED`. L'UI doit afficher l'écran « Choisis ton mot de passe » (`POST /api/admin/auth/mot-de-passe`) juste après la connexion.

### Objet `utilisateur` (forme publique, partout)

```json
{
  "id": 1,
  "email": "admin@dhiki.local",
  "nom": "Afi Mensah",
  "titre": "Directrice",
  "role": "admin",
  "actif": true,
  "motDePasseAChanger": false,
  "derniereConnexionLe": "2026-12-08T10:30:04.940Z"
}
```

`titre` et `derniereConnexionLe` peuvent être `null`. Dans `GET /api/admin/utilisateurs`, chaque objet a en plus `creeLe`.

### `POST /api/admin/auth/connexion`

Public (pas de session requise). Limite 10 / 15 min / IP.

Corps :

```json
{ "email": "admin@dhiki.local", "motDePasse": "dhiki-admin-2026" }
```

`200` — pose le cookie `dhiki_admin` :

```json
{
  "data": {
    "utilisateur": { "id": 1, "email": "admin@dhiki.local", "nom": "Afi Mensah", "titre": "Directrice", "role": "admin", "actif": true, "motDePasseAChanger": false, "derniereConnexionLe": "2026-12-08T10:30:04.940Z" },
    "permissions": ["articles", "rubriques", "temoignages", "questions_publiques", "questions_confidentielles", "urgences", "contacts_urgence", "utilisateurs", "journal"]
  }
}
```

Erreurs : `401 INVALID_CREDENTIALS` (« Email ou mot de passe incorrect. », aussi pour un compte désactivé), `400 VALIDATION_ERROR`, `403 CSRF`, `429 TOO_MANY_REQUESTS`.

### `POST /api/admin/auth/deconnexion`

Pas de corps. Ferme la session en base et efface le cookie. Fonctionne aussi sans session (idempotent).

`200` : `{ "data": { "deconnecte": true } }`

### `GET /api/admin/auth/moi`

`200` : même forme que la connexion (`{ data: { utilisateur, permissions } }`). `401 UNAUTHENTICATED` sans session. Accessible même avec `motDePasseAChanger: true`.

### `POST /api/admin/auth/mot-de-passe`

Session requise (accessible avec un mot de passe temporaire).

```json
{ "actuel": "ancien-mot-de-passe", "nouveau": "au-moins-10-caracteres" }
```

`nouveau` : 10 à 200 caractères, différent de `actuel`. Passe `motDePasseAChanger` à `false` et ferme **les autres** sessions de l'utilisateur (la session courante reste valide).

`200` : `{ data: { utilisateur, permissions } }`. Erreurs : `400 INVALID_PASSWORD`, `400 VALIDATION_ERROR` (`champ: "nouveau"`), `401`.

---

## 3. Rôles et permissions

Source unique : `backend/src/config/permissions.js`. `GET /moi` renvoie `permissions: string[]` — **l'UI doit se baser sur ces permissions** (menus, boutons), pas sur le rôle.

| Permission | Donne accès à | admin | editeur | moderateur | professionnel |
|---|---|:-:|:-:|:-:|:-:|
| `articles` | `/articles*` | ✔ | ✔ | | |
| `rubriques` | `GET /rubriques` | ✔ | ✔ | | |
| `temoignages` | `/temoignages*` | ✔ | ✔ | ✔ | |
| `questions_publiques` | `/questions/publiques*` | ✔ | | ✔ | ✔ |
| `questions_confidentielles` | `/questions/confidentielles*` (contenu lisible + réponse) | ✔ | | | ✔ |
| `urgences` | `/urgences*` (coordonnées des proches) | ✔ | | | ✔ |
| `contacts_urgence` | `/contacts-urgence*` | ✔ | | | |
| `utilisateurs` | `/utilisateurs*` (réservé au rôle `admin`) | ✔ | | | |
| `journal` | réservé (futur écran du journal d'audit) | ✔ | | | |

`GET /tableau-de-bord` est accessible à tous les rôles ; son contenu est filtré.

Toute mutation écrit une ligne dans `journal_audit` (`action`, `entite`, `entite_id`, `details` sans aucun texte libre ni contenu confidentiel).

---

## 4. Tableau de bord

### `GET /api/admin/tableau-de-bord`

Tous rôles. Les compteurs que le rôle n'a pas le droit de voir valent `null` (à masquer dans l'UI, pas à afficher comme 0).

```json
{
  "data": {
    "aFaire": {
      "questionsPubliquesAModerer": 2,
      "questionsConfidentiellesSansReponse": 1,
      "plusAncienneConfidentielleHeures": 30,
      "urgencesNouvelles": 0,
      "temoignagesAModerer": 3
    },
    "chiffres": {
      "questionsRecues7j": 12,
      "reponsesEnvoyees7j": 9,
      "articlesPublies": 23,
      "lecturesTotales": 1840
    },
    "activite": [
      { "action": "repondre", "entite": "question_publique", "entiteId": "8bcc326c-76c8-491a-ab35-adee910045ec", "auteur": "Afi Mensah", "creeLe": "2026-12-08T10:30:05.382Z" }
    ],
    "courbe": [
      { "jour": "2026-11-25", "questions": 0, "urgences": 0 },
      "… 14 entrées, de J-13 à aujourd'hui (fuseau Africa/Lome)"
    ]
  }
}
```

| Champ | Visible si permission | Définition |
|---|---|---|
| `aFaire.questionsPubliquesAModerer` | `questions_publiques` | statut `en_attente` |
| `aFaire.questionsConfidentiellesSansReponse` | `questions_confidentielles` | statut `en_attente` ou `attribuee`, non expirées |
| `aFaire.plusAncienneConfidentielleHeures` | `questions_confidentielles` | heures écoulées depuis la plus ancienne de ces questions ; `null` s'il n'y en a aucune |
| `aFaire.urgencesNouvelles` | `urgences` | statut `nouvelle` |
| `aFaire.temoignagesAModerer` | `temoignages` | statut `brouillon` (ou `relecture`) |
| `chiffres.questionsRecues7j` | `questions_publiques` ou `questions_confidentielles` | questions créées sur 7 jours glissants (seulement les types visibles par le rôle) |
| `chiffres.reponsesEnvoyees7j` | idem | réponses envoyées sur 7 jours glissants |
| `chiffres.articlesPublies` | `articles` | articles au statut `publie` |
| `chiffres.lecturesTotales` | `articles` | somme des `nbLectures` des articles publiés |
| `activite[]` | — | 12 dernières lignes du journal, **limitées aux entités visibles** par le rôle (les connexions/déconnexions n'y figurent pas). `auteur` peut être `null` (compte supprimé). |
| `courbe[].questions` | `questions_publiques` ou `questions_confidentielles` | sinon `null` |
| `courbe[].urgences` | `urgences` | sinon `null` |

Valeurs possibles de `activite[].entite` / `action` :

| `entite` | `action` |
|---|---|
| `question_publique` | `publier`, `rejeter`, `repondre`, `modifier_reponse` |
| `question_confidentielle` | `repondre`, `attribuer`, `clore` |
| `urgence` | `changer_statut` |
| `temoignage` | `publier`, `archiver`, `modifier`, `supprimer` |
| `article` | `creer`, `modifier`, `changer_statut`, `archiver` |
| `contact_urgence` | `creer`, `modifier`, `supprimer` |
| `utilisateur` | `creer`, `modifier`, `reinitialiser_mot_de_passe`, `changer_mot_de_passe` |

---

## 5. Questions publiques — permission `questions_publiques`

Rôles : admin, moderateur, professionnel. Les `id` sont des UUID.

### `GET /api/admin/questions/publiques`

Query : `statut` = `en_attente` (défaut) | `publiee` | `repondue` | `rejetee` | `toutes` ; `page`, `parPage`.
Tri : `en_attente` → plus anciennes d'abord (file d'attente) ; autres → plus récentes d'abord.

```json
{
  "data": [
    {
      "id": "8bcc326c-76c8-491a-ab35-adee910045ec",
      "contenu": "Est-ce normal d'avoir peur avant chaque examen ?",
      "pseudo": "Kossi",
      "statut": "en_attente",
      "reponse": null,
      "creeLe": "2026-12-08T10:30:05.000Z",
      "reponduLe": null,
      "reponduPar": null
    }
  ],
  "meta": { "page": 1, "parPage": 20, "total": 1 }
}
```

`pseudo`, `reponse`, `reponduLe`, `reponduPar` (nom affiché du répondant) peuvent être `null`.

### `PATCH /api/admin/questions/publiques/:id`

Corps discriminé par `action` :

| `action` | Corps | Statuts de départ permis | Effet |
|---|---|---|---|
| `publier` | `{ "action": "publier" }` | `en_attente`, `rejetee` | → `publiee` (visible sur le site, sans réponse) |
| `rejeter` | `{ "action": "rejeter" }` | `en_attente`, `publiee`, `repondue` | → `rejetee` (masquée) |
| `repondre` | `{ "action": "repondre", "reponse": "…" }` | `en_attente`, `publiee`, `rejetee` | → `repondue` (publiée avec la réponse ; `reponduPar` = moi) |
| `modifierReponse` | `{ "action": "modifierReponse", "reponse": "…" }` | `repondue` | corrige le texte de la réponse |

`reponse` : 10 à 4000 caractères (espaces de début/fin retirés).

`200` : `{ "data": <question à jour, même forme que la liste> }`.
Erreurs : `404 NOT_FOUND`, `409 INVALID_TRANSITION` (`details: { statutActuel, statutsPermis }`), `400 VALIDATION_ERROR`.

---

## 6. Questions confidentielles — permission `questions_confidentielles`

Rôles : admin, professionnel. Les questions expirées (purgées après 90 jours) n'apparaissent jamais.

### `GET /api/admin/questions/confidentielles`

Query : `statut` = `a_traiter` (défaut : `en_attente` + `attribuee`) | `en_attente` | `attribuee` | `repondue` | `close` | `toutes` ; `page`, `parPage`.
Tri : `a_traiter`, `en_attente`, `attribuee` → plus anciennes d'abord ; autres → plus récentes d'abord.

```json
{
  "data": [
    {
      "id": "190b0baf-a209-4fca-9b1e-b7465b77383b",
      "contenu": "…",
      "statut": "attribuee",
      "reponse": null,
      "creeLe": "2026-12-08T10:30:05.009Z",
      "reponduLe": null,
      "expireLe": "2027-03-08T10:30:05.009Z",
      "attribueeA": "Afi Mensah",
      "attribueeAId": 1,
      "reponduPar": null,
      "heuresAttente": 5
    }
  ],
  "meta": { "page": 1, "parPage": 20, "total": 1 }
}
```

`heuresAttente` : heures entières entre `creeLe` et `reponduLe` (ou maintenant si pas encore de réponse). `attribueeAId` permet de filtrer « mes questions » côté UI (comparer à `utilisateur.id`).

### `PATCH /api/admin/questions/confidentielles/:id`

| `action` | Corps | Statuts de départ permis | Effet |
|---|---|---|---|
| `repondre` | `{ "action": "repondre", "reponse": "…" }` (10 à 4000 car.) | `en_attente`, `attribuee`, `repondue` | → `repondue` ; le jeune la lit avec son code de suivi. Sur une question déjà `repondue`, remplace la réponse. |
| `attribuer` | `{ "action": "attribuer", "utilisateurId": 3 }` ou `{ "action": "attribuer", "utilisateurId": null }` | `en_attente`, `attribuee` | `utilisateurId` → `attribuee` ; `null` → retour à `en_attente` |
| `clore` | `{ "action": "clore" }` | `en_attente`, `attribuee`, `repondue` | → `close` |

Le destinataire d'une attribution doit être actif et avoir la permission `questions_confidentielles` (admin ou professionnel), sinon `400 INVALID_ASSIGNEE`. Pour proposer la liste des destinataires, un admin peut utiliser `GET /utilisateurs` ; pour un professionnel, proposer au minimum « Moi » (`utilisateur.id`) et « Personne » (`null`).

`200` : `{ "data": <question à jour> }`. Erreurs : `404`, `409 INVALID_TRANSITION`, `400`.

---

## 7. Demandes d'urgence — permission `urgences`

Rôles : admin, professionnel. Données personnelles (prénom, proche, téléphone, message) visibles **uniquement** ici ; elles sont supprimées automatiquement 30 jours après la demande.

### `GET /api/admin/urgences`

Query : `statut` = `a_traiter` (défaut : `nouvelle` + `en_cours`) | `nouvelle` | `en_cours` | `traitee` | `toutes` ; `page`, `parPage`.
Tri : `a_traiter`, `nouvelle`, `en_cours` → plus anciennes d'abord ; autres → plus récentes d'abord.

```json
{
  "data": [
    {
      "id": 4,
      "type": "proche",
      "prenom": "Ama",
      "procheNom": "Tante Akossiwa",
      "procheLien": "tante",
      "procheTelephone": "+228 90 00 00 01",
      "message": "Elle sait déjà un peu ce qui se passe.",
      "consentementLe": "2026-12-08T10:30:05.024Z",
      "statut": "nouvelle",
      "traitePar": null,
      "traiteLe": null,
      "creeLe": "2026-12-08T10:30:05.026Z",
      "expireLe": "2027-01-07T10:30:05.026Z"
    }
  ],
  "meta": { "page": 1, "parPage": 20, "total": 1 }
}
```

`type` : `proche` (mise en relation demandée) ou `inconnu` (le visiteur a ouvert l'option « parler à un·e professionnel·le » ; tous les champs personnels sont `null`).

### `PATCH /api/admin/urgences/:id`

```json
{ "statut": "en_cours" }
```

`statut` : `nouvelle` | `en_cours` | `traitee`. `traitePar` / `traiteLe` = moi / maintenant ; revenir à `nouvelle` les remet à `null`.
`200` : `{ "data": <demande à jour> }`. Erreurs : `404`, `400`.

---

## 8. Témoignages — permission `temoignages`

Rôles : admin, editeur, moderateur.

### `GET /api/admin/temoignages`

Query : `statut` = `brouillon` (défaut, file de modération ; inclut `relecture`) | `publie` | `archive` | `toutes` ; `page`, `parPage`. Brouillons : plus anciens d'abord ; autres : plus récents d'abord.

```json
{
  "data": [
    {
      "id": 152,
      "rubrique": { "slug": "anxiete", "nom": "Anxiété & stress" },
      "citation": "…",
      "auteurLibelle": "Edem, 20 ans · Lomé",
      "origine": "visiteur",
      "statut": "brouillon",
      "consentementDonneLe": "2026-12-08T10:30:05.040Z",
      "consentementVerifie": false,
      "creeLe": "2026-12-08T10:30:05.040Z",
      "modereLe": null
    }
  ],
  "meta": { "page": 1, "parPage": 20, "total": 1 }
}
```

`origine` : `visiteur` (déposé sur le site) ou `equipe`. `consentementDonneLe` est `null` pour l'équipe.

### `PATCH /api/admin/temoignages/:id`

| `action` | Corps | Statuts de départ permis | Effet |
|---|---|---|---|
| `publier` | `{ "action": "publier" }` | `brouillon`, `relecture`, `archive` | → `publie` ; pour `origine = visiteur`, `consentementVerifie` passe à `true` |
| `archiver` | `{ "action": "archiver" }` | `brouillon`, `relecture`, `publie` | → `archive` (retiré du site) |
| `modifier` | `{ "action": "modifier", "citation"?: "…", "auteurLibelle"?: "…" }` | tous | au moins un des deux champs ; `citation` 20 à 1200 car., `auteurLibelle` 2 à 80 car. |

`200` : `{ "data": <témoignage à jour> }`. Erreurs : `404`, `409 INVALID_TRANSITION`, `400`.

### `DELETE /api/admin/temoignages/:id`

Suppression définitive. `200` : `{ "data": { "supprime": true } }`. `404` si inconnu.

---

## 9. Rubriques et articles

### `GET /api/admin/rubriques` — permission `rubriques` (admin, editeur)

Toutes les rubriques (tous statuts), pour les listes déroulantes. Pas de pagination.

```json
{
  "data": [
    {
      "id": 1, "slug": "anxiete", "nom": "Anxiété & stress", "statut": "publie", "ordre": 1,
      "couleurFond": "#FDE8DE", "couleurTrait": "#C2623F",
      "nbArticles": 4, "nbArticlesPublies": 4, "nbExercices": 2, "nbTemoignages": 2
    }
  ]
}
```

`nbArticles` = articles non archivés ; `nbExercices` / `nbTemoignages` = publiés.

### Objet article (admin)

```json
{
  "id": 24,
  "slug": "gerer-l-anxiete-a-l-ecole",
  "titre": "Gérer l’anxiété à l’école",
  "description": "Bonjour monde. Deuxième phrase ici.",
  "statut": "brouillon",
  "rubrique": { "slug": "anxiete", "nom": "Anxiété & stress" },
  "dureeLectureMin": 1,
  "nbLectures": 0,
  "nbUtiles": 0,
  "enVedette": false,
  "publieLe": null,
  "creeLe": "2026-12-08T10:30:05.500Z",
  "modifieLe": "2026-12-08T10:30:05.500Z",
  "auteur": { "id": 1, "nom": "Afi Mensah", "titre": "Directrice" }
}
```

`GET /articles/:id`, `POST`, `PUT`, `PATCH`, `DELETE` renvoient en plus `"corpsHtml": "<p>…</p>"`. `auteur` peut être `null` (articles du seed). `statut` ∈ `brouillon` | `relecture` | `publie` | `archive`.

### `GET /api/admin/articles` — permission `articles` (admin, editeur)

Query :
- `statut` = `actifs` (défaut : tout sauf archivés) | `brouillon` | `relecture` | `publie` | `archive` | `toutes`
- `rubrique` = slug de rubrique (facultatif)
- `q` = recherche dans le titre, insensible à la casse et aux accents (max 60 car., facultatif)
- `page`, `parPage`

Tri : dernière modification d'abord. Réponse : liste d'objets article **sans** `corpsHtml` + `meta`.

### `GET /api/admin/articles/:id`

Article complet (avec `corpsHtml`), quel que soit son statut. `404` si inconnu.

### `POST /api/admin/articles`

```json
{
  "titre": "Gérer l’anxiété à l’école",
  "rubrique": "anxiete",
  "corpsHtml": "<p>…</p><h2>…</h2>",
  "description": "Résumé facultatif (max 300 car.)",
  "statut": "brouillon",
  "enVedette": false
}
```

| Champ | Règle |
|---|---|
| `titre` | 3 à 160 caractères, obligatoire |
| `rubrique` | slug d'une rubrique existante, obligatoire (`400 UNKNOWN_RUBRIQUE` sinon) |
| `corpsHtml` | obligatoire, ≤ 200 000 caractères ; **nettoyé côté serveur** (balises gardées : `p br h2 h3 strong em u s ul ol li blockquote a hr` ; `h1→h2`, `b→strong`, `i→em` ; liens ouverts en nouvel onglet ; `blockquote class="article-pullquote"` autorisé). S'il ne reste aucun texte : `400 VALIDATION_ERROR` (`champ: "corpsHtml"`). |
| `description` | facultatif ; vide ou absent → générée à partir des premières phrases du corps (≤ 180 car.) |
| `statut` | `brouillon` (défaut) \| `relecture` \| `publie` |
| `enVedette` | booléen, défaut `false` (mise en avant sur l'accueil) |

Calculé par le serveur : `slug` (titre sans accents, en minuscules, tirets ; suffixe `-2`, `-3`… si déjà pris), `dureeLectureMin` (~200 mots/min, min 1), `auteur` = moi, `publieLe` = maintenant si `statut = publie`.

`201` : `{ "data": <article complet> }`.

### `PUT /api/admin/articles/:id`

Même corps que `POST` (`titre`, `rubrique`, `corpsHtml` obligatoires ; `description` vide → régénérée ; `statut` / `enVedette` absents → inchangés).
Le `slug` est recalculé à partir du nouveau titre **seulement si l'article n'a jamais été publié** (`publieLe` null) ; ensuite il est figé pour ne pas casser les liens. `publieLe` est posé à la première publication et n'est plus modifié. L'auteur n'est pas modifié.

`200` : `{ "data": <article complet> }`. Erreurs : `404`, `400`.

### `PATCH /api/admin/articles/:id`

Publication / dépublication rapide ou mise en avant. Au moins un champ :

```json
{ "statut": "publie" }
{ "enVedette": true }
{ "statut": "brouillon", "enVedette": false }
```

`statut` : `brouillon` | `relecture` | `publie` | `archive`. Passer à `archive` retire aussi la mise en avant.
`200` : `{ "data": <article complet> }`.

### `DELETE /api/admin/articles/:id`

Archive l'article (`statut = archive`, `enVedette = false`) ; aucune suppression physique. `200` : `{ "data": <article complet> }`.

---

## 10. Contacts d'urgence — permission `contacts_urgence` (admin)

Seuls les contacts `verifie && actif` sont publiés sur le site (`GET /api/urgence/contacts`).

### Objet contact

```json
{
  "id": 1,
  "codePays": "TG",
  "ville": "Lomé",
  "nom": "CPASE — Centre psychosocial",
  "description": "Consultations gratuites.",
  "telephone": "+22890000000",
  "lien": null,
  "verifie": false,
  "verifieLe": null,
  "actif": true,
  "ordre": 1,
  "creeLe": "2026-10-01T18:00:00.000Z",
  "modifieLe": "2026-10-01T18:00:00.000Z"
}
```

### `GET /api/admin/contacts-urgence`

Tous les contacts (triés par pays, ordre, nom). Pas de pagination.

### `POST /api/admin/contacts-urgence` et `PUT /api/admin/contacts-urgence/:id`

Corps (le `PUT` remplace tout ; renvoyer tous les champs) :

```json
{
  "codePays": "TG",
  "ville": "Lomé",
  "nom": "CPASE — Centre psychosocial",
  "description": "Consultations gratuites.",
  "telephone": "+22890000000",
  "lien": null,
  "verifie": true,
  "actif": true,
  "ordre": 1
}
```

| Champ | Règle |
|---|---|
| `codePays` | 2 lettres ISO (mis en majuscules), défaut `TG` |
| `nom` | 2 à 120 caractères, obligatoire |
| `ville` | ≤ 80, facultatif (`""` ou `null` → `null`) |
| `description` | ≤ 500, facultatif |
| `telephone` | ≤ 25, chiffres, espaces, `+ ( ) . -` |
| `lien` | ≤ 500, commence par `http://`, `https://`, `tel:` ou `mailto:` |
| — | au moins `telephone` ou `lien` (sinon `VALIDATION_ERROR`, `champ: "telephone"`) |
| `verifie` | booléen, défaut `false`. Passer à `true` horodate `verifieLe` (conservé tant qu'il reste vérifié) ; `false` → `verifieLe = null` |
| `actif` | booléen, défaut `true` |
| `ordre` | entier 0 à 10000, défaut 0 |

`POST` → `201`, `PUT` → `200` : `{ "data": <contact> }`. `404` si inconnu.

### `DELETE /api/admin/contacts-urgence/:id`

`200` : `{ "data": { "supprime": true } }`.

---

## 11. Utilisateurs — rôle `admin` uniquement

### `GET /api/admin/utilisateurs`

Tous les comptes (actifs d'abord, puis par nom) : objets `utilisateur` + `creeLe`.

### `POST /api/admin/utilisateurs`

```json
{ "email": "kafui@dhiki.space", "nom": "Kafui Adjo", "titre": "Psychologue clinicienne", "role": "professionnel" }
```

`email` (mis en minuscules), `nom` 2 à 80, `titre` facultatif ≤ 80, `role` ∈ `admin` | `editeur` | `moderateur` | `professionnel`.

`201` :

```json
{
  "data": {
    "utilisateur": { "id": 3, "email": "kafui@dhiki.space", "nom": "Kafui Adjo", "titre": "Psychologue clinicienne", "role": "professionnel", "actif": true, "motDePasseAChanger": true, "derniereConnexionLe": null, "creeLe": "2026-12-08T10:30:05.818Z" },
    "motDePasseTemporaire": "aB3de-Fg4hJ-kM5np-Qr6sT"
  }
}
```

**Le mot de passe temporaire n'est renvoyé qu'une seule fois** : l'afficher avec un bouton « Copier » et prévenir qu'il ne sera plus visible. Erreur : `409 EMAIL_TAKEN`.

### `PATCH /api/admin/utilisateurs/:id`

Au moins un champ :

```json
{ "nom": "Kafui A.", "titre": null, "role": "moderateur", "actif": false }
```

`titre: null` ou `""` efface le titre. Désactiver un compte ferme immédiatement toutes ses sessions. Un admin ne peut ni se désactiver ni changer son propre rôle (`400 SELF_ACTION_FORBIDDEN`).
`200` : `{ "data": <utilisateur + creeLe> }`. Erreurs : `404`, `400`.

### `POST /api/admin/utilisateurs/:id/reinitialiser`

Pas de corps. Génère un nouveau mot de passe temporaire (`motDePasseAChanger = true`) et ferme toutes les sessions du compte. Interdit sur son propre compte (`400 SELF_ACTION_FORBIDDEN` → utiliser `/auth/mot-de-passe`).

`200` : `{ "data": { "utilisateur": { … }, "motDePasseTemporaire": "…" } }` (affiché une seule fois).

---

## 11 bis. Brouillons IA — session requise

> Réponses **sans** enveloppe `data`.

`GET /api/admin/ia` → `{ "disponible": true|false }` (aucune permission particulière).

`POST /api/admin/ia/brouillon` — corps `{ "type": "publique"|"confidentielle", "question": "…" }` (5 à 4000 caractères).
- Permission `questions_publiques` ou `questions_confidentielles` selon `type`.
- Réponse : `{ "brouillon": "…", "prioritaire": true|false }`. `prioritaire` vaut true quand le modèle repère un risque (idées suicidaires, violences).
- Rien n'est enregistré. Seul le texte de la question est envoyé à Anthropic, jamais le nom, le code ni les coordonnées.
- Erreurs : `503 ASSISTANT_INDISPONIBLE` (pas de clé), `422 ASSISTANT_REFUS`, `502 ASSISTANT_ERREUR`, `429` (60 par heure), `403 FORBIDDEN`.

## 12. Nouveaux endpoints publics (site)

Sans authentification ni en-tête CSRF.

### `GET /api/recherche?q=…`

`q` : 2 à 60 caractères. Insensible à la casse et aux accents (`ecole` trouve « École »). Cherche dans les rubriques publiées (nom, introduction), articles publiés (titre, description) et exercices publiés (titre, description) ; 8 résultats max par type, correspondances dans le titre d'abord.

```json
{
  "data": {
    "rubriques": [ { "slug": "sommeil", "nom": "Sommeil" } ],
    "articles": [ { "slug": "anxiete-coeur", "titre": "Pourquoi mon cœur s'accélère quand je stresse", "description": "…", "rubrique": { "slug": "anxiete", "nom": "Anxiété & stress" } } ],
    "exercices": [ { "slug": "respiration-4-7-8", "titre": "Respiration 4-7-8", "type": "respiration", "meta": "Exercice guidé · 5 min" } ]
  }
}
```

Erreur : `400 VALIDATION_ERROR` si `q` trop court/long.

### `GET /api/articles?limit=6&tri=recents`

`limit` 1 à 24 (défaut 6) ; `tri` = `recents` (défaut, date de publication) | `populaires` (lectures puis « utile ») | `vedette` (uniquement les articles `enVedette`, les plus récents d'abord).

```json
{
  "data": [
    {
      "slug": "anxiete-ecole",
      "titre": "…",
      "description": "…",
      "dureeLectureMin": 4,
      "nbLectures": 120,
      "nbUtiles": 18,
      "enVedette": true,
      "publieLe": "2026-10-01T18:00:00.000Z",
      "rubrique": { "slug": "anxiete", "nom": "Anxiété & stress", "couleurFond": "#FDE8DE" },
      "auteur": { "nom": "Afi Mensah", "titre": "Directrice" }
    }
  ]
}
```

`auteur` peut être `null`.

### `GET /api/articles/:slug` (modifié)

Ajout de `nbUtiles` et `enVedette` dans la réponse existante.

### `POST /api/articles/:slug/lu` et `POST /api/articles/:slug/utile`

Pas de corps. Incrémentent respectivement `nbLectures` et `nbUtiles` d'un article publié. Limite : 60 / heure / IP pour chacun (`429`). L'UI devrait n'appeler `/lu` qu'une fois par affichage et `/utile` qu'une fois par visiteur (mémoriser en `localStorage`).

`200` : `{ "data": { "nbLectures": 121, "nbUtiles": 18 } }`. `404` si l'article n'est pas publié.

### `GET /api/exercices`

Tous les exercices publiés (sans `config`) :

```json
{ "data": [ { "slug": "respiration-4-7-8", "type": "respiration", "titre": "Respiration 4-7-8", "meta": "Exercice guidé · 5 min", "description": "…", "rubrique": { "slug": "anxiete", "nom": "Anxiété & stress" } } ] }
```

`rubrique` peut être `null` (exercice transversal).

### `GET /api/temoignages?limit=6`

`limit` 1 à 20 (défaut 6). Témoignages publiés tirés au hasard :

```json
{ "data": [ { "citation": "…", "auteurLibelle": "Séna, 18 ans · Lomé", "rubrique": { "slug": "relations", "nom": "Relations & amitié" } } ] }
```

### Alertes d'urgence (`POST /api/urgence/demandes`, inchangé côté client)

L'email envoyé à l'équipe et le webhook ne contiennent **plus aucune donnée personnelle** : type, numéro, heure et lien `${ADMIN_URL}/admin/urgences`. Le webhook (`ALERTE_WEBHOOK_URL`, ex. n8n) reçoit :

```json
{ "evenement": "urgence.nouvelle", "type": "proche", "id": 4, "creeLe": "2026-12-08T10:30:05.026Z", "lien": "https://admin.dhiki.space/admin/urgences" }
```

`id` de la demande est désormais un nombre (auparavant une chaîne).

---

## 13. Développement et exploitation

### Identifiants de développement

Créés par `npm run db:seed` **uniquement si `NODE_ENV=development`** (jamais en production, ni avec `--production`) :

- Email : `admin@dhiki.local`
- Mot de passe : `dhiki-admin-2026`
- Rôle : `admin` — nom « Afi Mensah », titre « Directrice »

### Créer un compte (toute plateforme)

```bash
cd backend
npm run admin:creer -- --email a@b.c --nom "Nom Prénom" --role admin [--titre "Psychologue"]
```

Affiche une seule fois un mot de passe temporaire ; il devra être changé à la première connexion.

### Seed

- `npm run db:seed` (développement) : insère et met à jour les contenus d'exemple, met en avant `anxiete-ecole`, `confiance-reseaux`, `emotions-tristesse`, crée l'admin de développement.
- `npm run db:seed -- --production` : insère seulement ce qui manque, **sans jamais écraser** les lignes existantes.
- `npm run db:seed -- --production --forcer` : met aussi à jour les contenus existants.
- Les contacts d'urgence ne sont jamais dupliqués (même `codePays` + `nom`) et un contact vérifié n'est jamais modifié par le seed.

### Variables d'environnement ajoutées

| Variable | Rôle |
|---|---|
| `ADMIN_ORIGIN` | Origine du back-office si servi sur un sous-domaine (ajoutée au CORS). `BACKOFFICE_ORIGIN` reste accepté. |
| `ADMIN_URL` | URL publique du back-office dans les alertes (défaut : `FRONTEND_ORIGIN`). |
| `ALERTE_WEBHOOK_URL` | Webhook POST JSON pour chaque demande d'urgence (timeout 5 s, erreurs journalisées). |
| `ANTHROPIC_API_KEY`, `ASSISTANT_MODEL` | Assistant IA du site (`/api/assistant`) et brouillons du back-office (`/api/admin/ia`). Sans clé : le site passe en mode guidé et le bouton « Proposer un brouillon » est masqué. Modèle par défaut : `claude-opus-5-5`. |

En production, si ni `SMTP_HOST` + `ALERTE_EMAIL` ni `ALERTE_WEBHOOK_URL` ne sont configurés, un avertissement bien visible est écrit au démarrage.

### Assistant public `/api/assistant`
- `GET /api/assistant` → `{ data: { disponible } }`.
- `POST /api/assistant` avec `{ messages: [{ role: 'user'|'assistant', content }] }` : de 1 à 30 messages alternés, qui commencent et finissent par `user`, 2000 caractères au plus chacun.
  - Réponse en flux SSE : `{type:'risque',niveau:'crise'|'protection'}`, puis `{type:'texte',texte}`…, puis `{type:'fin',refus}` ou `{type:'erreur',message}`.
  - Limite : 40 requêtes par 15 minutes. Aucune conversation n'est conservée, ni son contenu dans les journaux.
  - nginx : `proxy_buffering off` sur cette route (voir `deploy/installer.sh`).
