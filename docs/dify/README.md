# Agent Dify de Dhiki

Le chatbot du site (la fenêtre « Dhiki ») parle à un agent Dify. Le site envoie le message de la personne, Dify répond avec sa consigne et sa base de connaissance.

## Fichiers

- `consigne-agent.md` : la consigne à coller dans l'agent.
- `connaissances/` : la base de connaissance (8 thèmes avec leurs lectures en entier, les outils, les idées reçues, l'aide et les pages du site). Ces fichiers sont générés depuis la base de données : après une modification des contenus, relancer `npm run dify:exporter` dans `backend/` puis remplacer les fichiers dans Dify.

## Créer l'agent

1. Dans Dify, **Connaissances > Créer** : déposer tous les fichiers de `connaissances/`. Découpage automatique, recherche hybride.
2. **Studio > Créer une application > Agent** (ou Chatbot). Coller `consigne-agent.md` dans les instructions, ajouter la base de connaissance en contexte, choisir le modèle.
3. Sur la page de l'agent : **Accès API > Clé API**. Copier la clé (elle commence par `app-`).
4. La coller dans `backend/.env` : `DIFY_API_KEY=app-...` puis redémarrer le serveur.

`DIFY_API_URL` reste `https://api.dify.ai/v1` pour Dify Cloud. Avec un Dify installé sur votre propre serveur, mettre son adresse suivie de `/v1`.

## Ce que fait le site autour de Dify

- Il détecte lui-même les messages qui évoquent un danger (idées suicidaires, violences) : la fenêtre affiche alors le bouton Urgence et les numéros 117 / 118, et il ajoute une consigne de sécurité au message envoyé à l'agent.
- Chaque conversation a un identifiant tiré au hasard : Dify ne peut pas relier deux conversations entre elles ni à une personne. Dhiki ne garde rien.
- Les tirets longs sont retirés des réponses.
