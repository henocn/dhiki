# Agent Dify de Dhiki

Le chatbot du site (la fenêtre « Dhiki ») parle à une application Dify, sur le Dify installé sur le serveur : https://dify.dekaeditions.tg (le même que pour la Semaine de l'industrie).

## Fichiers

- `consigne-agent.md` : la consigne à coller dans l'application.
- `connaissances/base-connaissances-dhiki.md` : la base de connaissance, un seul fichier de 95 passages, chacun sous un titre « # » avec son lien sur le site (l'accueil, l'aide, les pages, les 8 thèmes, les 9 outils, les 8 idées reçues, les 23 lectures découpées par intertitre). Il est généré depuis la base de données : après une modification des contenus, relancer `npm run dify:exporter` dans `backend/` et remplacer le document dans Dify.

## Créer l'application (mêmes réglages que « Assistant Semaine de l'industrie »)

1. **Connaissances > Créer** : nom `Dhiki`, déposer `base-connaissances-dhiki.md`.
   - Découpage personnalisé : séparateur `\n# `, longueur maximale 1500 tokens, chevauchement 50. Garder « remplacer les espaces en trop ».
   - Qualité haute, embeddings `gemini-embedding-001` (Google).
   - Recherche hybride : sémantique 0,7, mots-clés 0,3, Top K 5, sans reranking.
2. **Studio > Créer une application > Chatbot**, nom `Assistant Dhiki`.
   - Coller `consigne-agent.md` dans les instructions.
   - Contexte : ajouter la connaissance `Dhiki`.
   - Modèle : le même que la Semaine de l'industrie (`gpt-5.6`, OpenAI) convient.
   - Pas d'envoi d'images, pas de questions suggérées : le site ne les affiche pas.
3. **Accès API > Clé API** : copier la clé (`app-…`).
4. Dans `backend/.env` : `DIFY_API_KEY=app-…`, puis redémarrer le serveur. `DIFY_API_URL` est déjà réglée sur `https://dify.dekaeditions.tg/v1`. Faire de même dans le `.env` de Dhiki sur le serveur.

## Ce que fait le site autour de Dify

- Il détecte lui-même les messages qui évoquent un danger (idées suicidaires, violences) : la fenêtre affiche le bouton Urgence et les numéros 117 / 118, et une consigne de sécurité est ajoutée au message envoyé à l'application.
- Chaque conversation a un identifiant tiré au hasard : Dify ne peut pas relier deux conversations entre elles ni à une personne.
- Les conversations sont gardées par Dify, sur votre serveur (journaux de l'application). Elles ne partent pas chez un tiers, sauf le texte envoyé au fournisseur du modèle pour générer la réponse.
- Les tirets longs sont retirés des réponses.
