# Dhiki — Système de design « Tissage »

Référence obligatoire pour toute page du site public et du back-office.

## Concept

Dhiki aide les jeunes à « retisser le fil ». La signature visuelle vient du **kente éwé**, le tissu tissé du Togo et de la région Volta, et de la **lagune de Lomé**. Elle suit un principe : *un seul élément audacieux par écran, tout le reste est calme*.

- **Le tissage** : la bande kente (`components/illustrations/Tissage.jsx`) et `MonTissu.jsx`, où chaque jour noté devient un carré.
- **Le soleil qui respire** : `Soleil.jsx`, la pièce centrale de l'accueil.
- **Les emblèmes de thèmes** : `Emblemes.jsx`, des SVG sur mesure, sans photo à télécharger.
- **La météo intérieure** : `lib/meteo.js` et `illustrations/Meteo.jsx`, le vocabulaire partagé des humeurs.

## Jetons (toujours via les utilitaires Tailwind, jamais de hex brut dans le JSX)

| Utilitaire | Rôle |
|---|---|
| `bg-paper` | fond de page |
| `bg-surface` / `bg-surface-2` | cartes / zones secondaires |
| `text-ink` / `text-ink-soft` / `text-ink-faint` | texte principal / secondaire / décoratif (≥ 18 px uniquement) |
| `border-line` | filets |
| `indigo` / `indigo-deep` / `indigo-tint` / `on-indigo` | marque, actions principales, sections sombres |
| `gold` / `gold-tint` | accent signature (kente) : fonds, puces, sélection. Le texte posé sur `bg-gold` est toujours `#161a2e` |
| `palm` / `palm-tint` | succès, calme, réponses des pros |
| `clay` / `clay-tint` / `on-clay` | urgence et aide uniquement, rien d'autre |
| `lagoon`, `lilac` | illustrations, petites touches |

Le mode nuit (`data-theme="nuit"`) redéfinit les variables : ne codez rien en dur, et tout suit. Les « affiches » de thèmes (`lib/themes.js` → `teinte`, `encre`, `accent`) gardent leurs couleurs propres dans les deux modes.

## Typographie

- **Titres** : `font-display` (Bricolage Grotesque), graisse 600 partout (`font-semibold`, jamais `font-bold`), taille optique automatique. Trois tailles seulement, par rôle : `.titre-affiche` (ciel de l'accueil, affiche d'un thème, bandeau d'Aide), `.titre-page` (le h1 de toutes les autres pages), `.titre-section` (les h2). Pas de `text-[clamp(...)]` maison sur un titre.
- **Texte** : Figtree, 17 px de base, interligne 1.6. Une phrase d'introduction au plus sous un titre (`.intro-section`), et seulement si elle apprend quelque chose. Lecture longue : `.texte-long` (65 caractères, interligne 1.75).
- **Citations et témoignages** : `font-quote` (Instrument Serif), en grand. Uniquement pour des paroles rapportées.
- **Interdits** :
  - les libellés en MAJUSCULES ;
  - les surtitres décoratifs au-dessus des titres ;
  - les numéros « 01 / 02 » s'il n'y a pas de vraie séquence ;
  - un seul mot coloré ou en italique dans un titre ;
  - les emojis.

## Composants partagés (`components/ui.jsx`, `Toasts.jsx`)

- **Classes** : `.btn` + `.btn-indigo` | `.btn-gold` | `.btn-clay` | `.btn-contour` | `.btn-discret` | `.btn-sombre` (sur fond sombre), avec `.btn-sm` et `.btn-icone`. `.carte`, `.carte-interactive`, `.puce` (`aria-pressed`/`aria-checked` pour l'état), `.etiquette`, `.champ` + `.saisie`, `.lien`, `.conteneur`, `.squelette`.
- **Composants** : `Chargement`, `EtatErreur`, `EtatVide`, `LienRetour`, `EnteteSection` (avec `lien={{ to, libelle }}`), `LienSuite` (lien souligné + flèche pour toute action secondaire), `MosaiqueThemes`, `CarteTheme`, `CarteArticle`, `CarteOutil`, `Auteur`, `BoutonFavori`, et `Modale` (focus piégé, Échap, feuille venant du bas sur mobile ; `ton="sombre"` pour l'aide).
- **Notifications** : `useToasts().notifier('Publié', { action: { libelle: 'Annuler', faire } })`, avec le même verbe que le bouton.
- **Icônes** : `lucide-react`, toujours avec `aria-hidden="true"`. Un bouton qui n'a qu'une icône porte un `aria-label`.
- **Données locales** (`lib/local.js`) : `meteoLocale`, `noterMeteo`, `favorisLocaux`, `basculerFavori`, `toutEffacer`. Les écrits restent dans `lib/ecrits.js`.
- **API** : `api(path, { method, body })`, `useApi(path)` et `precharger(path)` dans `lib/api.js`.
- **Contacts d'aide** : `content/aide.js`. N'affichez jamais un numéro vide : le composant masque le bouton.

## Mise en page

- Mobile d'abord : vérifier à 375 px, 768 px, 1024 px et 1440 px. Le pouce est en bas, où se trouve la barre d'onglets (prévoir `pb-24` sur mobile si un élément est fixé en bas).
- Espacement entre sections : classes `.section` (haut et bas) et `.section-suite` (bas seulement) pour le public, premier bloc d'une page en `pt-10 sm:pt-16` ; un rythme dense pour l'admin.
- Mobile : deux tuiles par ligne (thèmes, outils), jamais une pile de grandes cartes. L'action principale d'une page doit être visible sur le premier écran.
- Pages immersives (exercices, Faire le point) : colonne étroite, pas de barre d'onglets ni de pied de page.
- **Rayons de bord** :
  - 999 pour les boutons et les puces ;
  - `--radius-card` (20 px) pour les cartes ;
  - `--radius-panel` (32 px) pour les grands panneaux et les affiches.
- Cibles tactiles de 44 px minimum. Une seule action principale par écran.

## Ne pas ressembler à un site généré par IA (retour de la relecture, décembre 2026)

La relecture a validé ce qui est **illustré, coloré et propre à Dhiki**, et rejeté ce qui ressemble à un site généré automatiquement.

**Ce qui fonctionne et sert de référence :**
- la mosaïque des thèmes (aplats pastel `THEMES[slug].teinte` + emblème SVG sur mesure) ;
- la grille « météo intérieure » (icônes météo dessinées) ;
- le ciel de Lomé de l'accueil (heure réelle, cocotiers, pirogue, reflet tissé) ;
- la bande kente animée.

**Interdits :**
- carte « icône lucide dans un carré teinté + titre gras + paragraphe gris + lien → ». Montrer plutôt le contenu réel : des phrases d'exemple, un aperçu d'interface, des chiffres ou un motif SVG du sujet (`MotifOutil`, `Motif`, `Embleme`, `MeteoIcone`) ;
- cartes bleu nuit à fin liseré utilisées comme conteneur par défaut ;
- héro en deux colonnes « énorme titre extra-gras à gauche + visuel à droite » ;
- navigation en pilules avec l'onglet actif sur fond plein. On utilise du texte, avec un fil kente sous la page active ;
- titres en 800 avec un interlettrage très serré : 700 au maximum, 600 pour les très grands titres ;
- grilles 50/50 symétriques partout : préférer 7/5, du décalage, de légères inclinaisons (notes épinglées).

**À privilégier :**
- des aplats pastel avec leur propre encre, qui restent les mêmes en mode nuit ;
- Instrument Serif (`font-quote`) pour toutes les voix humaines : témoignages, phrases d'exemple, numéros d'étapes ;
- de grands chiffres pour les durées et les étapes ;
- des aperçus concrets plutôt que des descriptions, par exemple un vrai code secret de question ou une vraie bulle de discussion ;
- des détails locaux (Lomé, lagune, cocotiers, kente), sans cliché ;
- une seule action principale par bloc. L'action secondaire prend la forme d'un lien souligné, pas d'un deuxième bouton pilule.

**Bouton « Quitter ce site » :** dans l'en-tête sur mobile seulement (« Quitter », un téléphone n'a pas de touche Maj). Sur ordinateur, le raccourci Maj ×3 fonctionne partout. Le bouton complet reste sur les pages Aide et Navigation sûre.

## Mouvement

- **Un seul moment orchestré** : l'ouverture de l'accueil. Ailleurs, le mouvement répond à un geste : ouvrir, choisir, confirmer.
- **Changement de page** : un fondu court (`.page-entree`, posé une fois dans `Layout`). D'une affiche de thème vers sa page, l'emblème voyage (View Transitions, `useVersTheme` dans `ui.jsx`) ; sans prise en charge, le lien reste un lien normal.
- **Vitesse perçue** : `useApi` garde les contenus publics en mémoire et `App.jsx` précharge les pages principales pendant un temps mort. Pas de bibliothèque d'animation : tout est en CSS natif, pour rester léger en 3G.
- Animer uniquement `transform` et `opacity`. Durées : 150 ms pour un retour au toucher, 200-300 ms pour un changement d'état. Easing `ease-(--ease-out)`.
- **Pas** de fondu-glissé systématique sur chaque section, ni d'effet au survol de chaque élément.
- `prefers-reduced-motion` est géré globalement. Un exercice minuté doit rester utilisable sans animation (compte à rebours en texte).

## Ton éditorial

- Tutoiement, phrases courtes, chaleureuses, jamais culpabilisantes. Valider d'abord (« c'est normal de… »), puis proposer un petit pas.
- **Écriture inclusive** avec le point médian : seul·e, ami·e, professionnel·le.
- **Jamais d'impasse** : chaque fin de parcours propose une suite. Un état vide = une phrase + une action.
- **Pas de faux chiffres, pas de fausse urgence**, pas de série à tenir (pas de « tu as perdu ta série »).
- **Respect de l'utilisateur** : dire combien de temps ça prend et ce qui arrive ensuite. Tout est facultatif sauf le strict nécessaire.
- **Données** : rappeler, là où c'est utile, que les écrits restent sur l'appareil.

## Sécurité émotionnelle

- « J'ai besoin d'aide » est toujours dans l'en-tête, « Quitter » aussi sur mobile (Maj ×3 sur ordinateur). Ne pas les dupliquer dans les pages sauf à un moment pertinent, par exemple dans un bilan.
- Contenu difficile (deuil, idées noires) : une note d'avertissement repliable avant le contenu.
- Les écrans d'exercices et de crise sont **sourds** : fonds `indigo-deep` ou `paper`, peu de couleur, aucun son automatique.
