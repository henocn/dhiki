# Agent Dify de Dhiki

Le chatbot du site (la fenêtre « Dhiki ») parle à une application Dify, sur le Dify installé sur le serveur : https://dify.dekaeditions.tg (le même que pour la Semaine de l'industrie).

## Fichiers

- `assistant-dhiki.yml` : l'application, prête à importer (consigne, modèle et réglages identiques à « Assistant Semaine de l'industrie »).
- `connaissances/base-connaissances-dhiki.md` : la base de connaissance, un seul fichier de 95 passages, chacun sous un titre « # » avec son lien sur le site. Généré depuis la base de données : après une modification des contenus, relancer `npm run dify:exporter` dans `backend/` et remplacer le document dans Dify.
- `consigne-agent.md` : la consigne seule, déjà incluse dans le fichier d'import.

## Créer l'application sur https://dify.dekaeditions.tg (5 minutes)

1. **Connaissances > Créer une connaissance** : déposer `base-connaissances-dhiki.md`, puis :
   - Découpage personnalisé : séparateur `\n# `, longueur maximale 1500, chevauchement 50.
   - Qualité haute, modèle d'embeddings `gemini-embedding-001`.
   - Recherche hybride, sémantique 0,7 / mots-clés 0,3, Top K 5.
   - Enregistrer, puis renommer la connaissance `Dhiki`.
2. **Studio > Importer un fichier DSL** : choisir `assistant-dhiki.yml`. L'application « Assistant Dhiki » est créée avec sa consigne et son modèle.
3. Dans l'application : **Contexte > Ajouter** la connaissance `Dhiki`, puis **Publier**.
4. **Accès API > Clé API > Créer** : copier la clé (`app-…`) dans `backend/.env` (`DIFY_API_KEY=app-…`) et redémarrer le serveur. `DIFY_API_URL` est déjà réglée sur `https://dify.dekaeditions.tg/v1`.

## Ce que fait le site autour de Dify

- Il détecte lui-même les messages qui évoquent un danger (idées suicidaires, violences) : la fenêtre affiche le bouton Urgence et les numéros 117 / 118, et une consigne de sécurité est ajoutée au message envoyé à l'application.
- Chaque conversation a un identifiant tiré au hasard : Dify ne peut pas relier deux conversations entre elles ni à une personne.
- Les conversations sont gardées par Dify, sur votre serveur (journaux de l'application). Elles ne partent pas chez un tiers, sauf le texte envoyé au fournisseur du modèle pour générer la réponse.
- Les tirets longs sont retirés des réponses.
