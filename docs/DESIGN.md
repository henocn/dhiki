# Dhiki — Système de design « Tissage »

Référence obligatoire pour toute page du site public et du back-office.

## Concept

Dhiki aide les jeunes à « retisser le fil ». La signature visuelle vient du **kente éwé**, le tissu tissé du Togo et de la région Volta, et de la **lagune de Lomé**. La direction s'appelle **« papier et fil »** : un papier chaud (coton écru), de grands titres en serif fin, et des **fils** (filets fins) à la place des boîtes. La couleur est rare, donc elle compte : elle vient des thèmes, des icônes météo et du kente.

Principe : *un seul élément audacieux par écran, tout le reste est calme*.

- **Le ciel de Lomé** : l'ouverture de l'accueil (heure réelle, cocotiers, pirogue, soleil qui respire).
- **Le pagne des thèmes** : `MosaiqueThemes`, huit pièces de couleur cousues bord à bord, sans espace, chacune avec son emblème (`Emblemes.jsx`).
- **Les perles sur un fil** : `ChoixMeteo`, les neuf météos intérieures posées sur un fil (une ligne sur ordinateur, trois rangs sur mobile). `MonTissu.jsx` : chaque jour noté devient un carré.
- **Le grain** : le fond de page porte un bruit très léger (`--grain` dans `index.css`), pour que le papier ait une matière. Rien à faire dans les pages.
- **La nuit, une fois par page** : sur l'accueil, « Mythe ou réalité ? » reprend le ciel de nuit de l'ouverture (dégradé indigo, quelques étoiles). Bandeau bas sur deux colonnes : à gauche l'idée reçue en Fraunces romain, à droite le titre « Mythe ou réalité ? » dont les deux mots sont les boutons. La bonne réponse est entourée au stylo (tracé or qui se dessine), l'autre barrée, puis l'explication se déplie. Annotation manuscrite « touche ta réponse » comme sur l'ouverture. À ne pas refaire (jugé « très IA » par l'utilisateur) : boutons pilules, pastilles de progression lumineuses, lueur en dégradé, filet coloré à gauche de la réponse, italique géant centré.
- **Le tissage** : la bande kente (`Tissage.jsx`) en bas du ciel, en tête de pied de page et sous l'affiche d'un thème. Nulle part ailleurs.

## Jetons (toujours via les utilitaires Tailwind, jamais de hex brut dans le JSX)

| Utilitaire | Rôle |
|---|---|
| `bg-paper` | fond de page |
| `bg-surface` / `bg-surface-2` | champs de saisie, fenêtres / bandeau sable (une seule bande par page au plus) |
| `text-ink` / `text-ink-soft` / `text-ink-faint` | texte principal / secondaire / décoratif (≥ 18 px uniquement) |
| `border-line` | les fils : séparent les lignes d'une liste, les colonnes, les sections |
| `indigo` / `indigo-deep` / `indigo-tint` / `on-indigo` | marque, actions principales, sections sombres |
| `gold` / `gold-tint` | accent signature (kente) : fonds, puces, sélection. Le texte posé sur `bg-gold` est toujours `#161a2e` |
| `palm` / `palm-tint` | succès, calme, réponses des pros |
| `clay` / `clay-tint` / `on-clay` | urgence et aide uniquement, rien d'autre |
| `lagoon`, `lilac` | illustrations, petites touches |

Le mode nuit (`data-theme="nuit"`) redéfinit les variables : ne codez rien en dur, et tout suit. Les « affiches » de thèmes (`lib/themes.js` → `teinte`, `encre`, `accent`) gardent leurs couleurs propres dans les deux modes.

## Typographie

- **Titres (h1, h2)** : `font-display` (Fraunces, serif variable à taille optique), graisse **400**, jamais de gras. Trois tailles seulement, par rôle : `.titre-affiche` (ciel de l'accueil, affiche d'un thème, bandeau d'Aide), `.titre-page` (le h1 de toutes les autres pages), `.titre-section` (les h2). Pas de `text-[clamp(...)]` maison sur un titre.
- **Petits titres (h3, h4), libellés, boutons** : Figtree en 600 (`font-semibold`, jamais `font-bold`).
- **Texte** : Figtree, 17 px de base, interligne 1.6. Une phrase d'introduction au plus sous un titre (`.intro-section`), et seulement si elle apprend quelque chose. Lecture longue : `.lecture-belle` (article) ou `.texte-long`.
- **Voix humaines** (témoignages, idées reçues) : Fraunces en romain (`font-quote`), entre guillemets français avec espaces insécables. L'italique reste pour les questions du public sur la page Questions.
- **Chiffres** (durées, rangs d'une liste) : Fraunces 400 en grand, l'unité en Figtree petit et gris.
- **Textes venus de la base** (titres, citations) : passer par `typo()` de `lib/utils.js` (apostrophe courbe, espace insécable avant ? ! : ;).
- **Back-office** : pas de serif (`.espace-admin` remet Figtree partout).
- **Interdits** :
  - les libellés en MAJUSCULES ;
  - les surtitres décoratifs au-dessus des titres ;
  - les numéros « 01 / 02 » s'il n'y a pas de vraie séquence ;
  - un seul mot coloré ou en italique dans un titre ;
  - les emojis ;
  - les tirets longs dans les textes.

## Composants partagés (`components/ui.jsx`, `Toasts.jsx`)

- **Classes** : `.btn` + `.btn-indigo` | `.btn-gold` | `.btn-clay` | `.btn-contour` (bord fin, fond transparent) | `.btn-discret` | `.btn-sombre` (sur fond sombre), avec `.btn-sm` et `.btn-icone`. `.fil`, `.puce` (`aria-pressed`/`aria-checked` pour l'état), `.champ` + `.saisie`, `.lien`, `.conteneur`, `.squelette`. `.carte` reste pour les formulaires et les fenêtres, pas pour ranger du contenu.
- **Listes** : une liste est une suite de lignes séparées par un fil (`border-t border-line`, fermée par `border-b`), jamais une grille de cartes. La classe `.ligne` sur le lien fait se tendre le fil au survol (un trait d'encre le parcourt). `LigneArticle` (rang, titre en serif, début du texte, durée), `LigneOutil` (petite animation sur le papier du thème, nom, durée en grand).
- **Section en deux colonnes** (ordinateur) : titre à gauche (4/12, collant), lignes à droite (8/12). Sur mobile, le titre passe au-dessus.
- **Thèmes** : `MosaiqueThemes` (le pagne), `CarteTheme` seule quand il n'y en a qu'une ou deux (`cousue` enlève l'arrondi). Pour proposer une suite (fin d'exercice, bilan), coudre `CarteOutil cousue` et `CarteTheme cousue` dans un conteneur `.pagne` : au survol, la pièce visée garde sa couleur et les autres s'effacent un peu. Un thème cité dans une ligne se marque par un petit carré de sa couleur, pas par une pastille.
- **Voix** : `Temoignage` (note épinglée : papier du thème, ruban tissé, légère inclinaison qui se redresse au survol ; choix de l'utilisateur, ne pas l'aplatir). `NoteEpinglee` : un papier teinté posé à plat, pour ce qu'il faut retenir.
- **Autres** : `Chargement`, `EtatErreur`, `EtatVide`, `LienRetour`, `EnteteSection` (avec `lien={{ to, libelle }}`), `LienSuite` (lien souligné + flèche pour toute action secondaire), `CarteArticle` (couverture d'une lecture mise en avant), `CarteOutil` (suite d'un parcours), `BoutonFavori`, `Apparait`, et `Modale` (focus piégé, Échap, feuille venant du bas sur mobile ; `ton="sombre"` pour l'aide).
- **Notifications** : `useToasts().notifier('Publié', { action: { libelle: 'Annuler', faire } })`, avec le même verbe que le bouton.
- **Icônes** : `lucide-react`, toujours avec `aria-hidden="true"`. Un bouton qui n'a qu'une icône porte un `aria-label`.
- **Données locales** (`lib/local.js`) : `meteoLocale`, `noterMeteo`, `favorisLocaux`, `basculerFavori`, `toutEffacer`. Les écrits restent dans `lib/ecrits.js`.
- **API** : `api(path, { method, body })`, `useApi(path)` et `precharger(path)` dans `lib/api.js`.
- **Contacts d'aide** : `content/aide.js`. N'affichez jamais un numéro vide : le composant masque le bouton.

## Mise en page

- Mobile d'abord : vérifier à 375 px, 768 px, 1024 px et 1440 px. Le pouce est en bas, où se trouve la barre d'onglets (prévoir `pb-24` sur mobile si un élément est fixé en bas).
- Espacement entre sections : classes `.section` (haut et bas) et `.section-suite` (bas seulement) pour le public, premier bloc d'une page en `pt-10 sm:pt-16` ; un rythme dense pour l'admin.
- Mobile : le pagne des thèmes en deux colonnes, les outils et les lectures en lignes. Jamais une pile de grandes cartes. L'action principale d'une page doit être visible sur le premier écran.
- Pages immersives (exercices, Faire le point) : colonne étroite, pas de barre d'onglets ni de pied de page.
- **Rayons de bord** :
  - 999 pour les boutons et les puces ;
  - `--radius-card` (14 px) pour les petits papiers teintés et les champs ;
  - `--radius-panel` (20 px) pour le pagne, une couverture, une fenêtre.
- Cibles tactiles de 44 px minimum. Une seule action principale par écran.

## Ne pas ressembler à un site généré par IA (retour de la relecture, décembre 2026)

La relecture a validé ce qui est **illustré, coloré et propre à Dhiki**, et rejeté ce qui ressemble à un site généré automatiquement. La direction « papier et fil » va au bout de cette idée : moins de boîtes, plus de typographie.

**Ce qui fonctionne et sert de référence :**
- le ciel de Lomé de l'accueil ;
- le pagne des thèmes (aplats `THEMES[slug].teinte` cousus, emblème SVG sur mesure, nom en serif) ;
- les perles météo sur leur fil ;
- les listes en lignes, avec un grand chiffre en serif (durée, rang).

**Interdits :**
- carte « icône lucide dans un carré teinté + titre gras + paragraphe gris + lien → » ;
- une grille de cartes arrondies à ombre douce pour ranger du contenu : faire des lignes séparées par un fil, ou des colonnes séparées par un fil ;
- panneaux pastel ou bleu nuit utilisés comme conteneur par défaut ;
- pastilles et étiquettes colorées autour d'une information (durée, thème) : l'écrire en texte gris, avec au besoin un petit carré de couleur ;
- notes inclinées, rubans adhésifs, effets de carte qui se retourne ;
- héro en deux colonnes « énorme titre extra-gras à gauche + visuel à droite » ;
- navigation en pilules avec l'onglet actif sur fond plein. On utilise du texte, avec un fil kente sous la page active ;
- titres en gras : un grand titre est en serif 400.

**À privilégier :**
- le papier nu : une section n'a pas de fond, sauf un bandeau (nuit ou sable) par page au plus ;
- la couleur portée par le contenu (pagne, icônes météo, petite animation d'un outil), pas par les conteneurs ;
- du blanc autour des titres, des colonnes de texte étroites ;
- pas de « comment ça marche » en trois étapes numérotées ni d'exemple inventé : une phrase et un bouton suffisent (bloc Questions de l'accueil, jugé « trop IA et trop de texte » par l'utilisateur dans sa version à étapes) ;
- la fenêtre de Dhiki (assistant) se réduit à un champ : un nom, une croix, le champ, coins de 10 px. Pas de bandeau sombre, de mascotte en pied, de liste de suggestions ni de bulles très arrondies (jugé « trop touffu et trop IA » par l'utilisateur). Sans IA, le champ cherche dans le site ;
- des détails locaux (Lomé, lagune, cocotiers, kente), sans cliché ;
- une seule action principale par bloc. L'action secondaire prend la forme d'un lien souligné ou d'un bouton à contour, pas d'un deuxième bouton plein.

**Bouton « Quitter ce site » :** dans l'en-tête sur mobile seulement (« Quitter », un téléphone n'a pas de touche Maj). Sur ordinateur, le raccourci Maj ×3 fonctionne partout. Le bouton complet reste sur les pages Aide et Navigation sûre.

## Mouvement

- **Un seul moment orchestré** : l'ouverture de l'accueil. Ailleurs, le mouvement répond à un geste : ouvrir, choisir, confirmer.
- **Changement de page** : un fondu court (`.page-entree`, posé une fois dans `Layout`). D'une affiche de thème vers sa page, l'emblème voyage (View Transitions, `useVersTheme` dans `ui.jsx`) ; sans prise en charge, le lien reste un lien normal.
- **Vitesse perçue** : `useApi` garde les contenus publics en mémoire et `App.jsx` précharge les pages principales pendant un temps mort. Pas de bibliothèque d'animation : tout est en CSS natif, pour rester léger en 3G.
- Animer uniquement `transform` et `opacity`. Durées : 150 ms pour un retour au toucher, 200-300 ms pour un changement d'état. Easing `ease-(--ease-out)`.
- **Apparition au défilement** : `Apparait` (dans `ui.jsx`) fait monter doucement un bloc quand il entre à l'écran, une seule fois. À réserver aux blocs forts d'une page (le pagne, une liste, des citations), avec `retard` pour décaler des voisins. Pas sur chaque paragraphe, pas d'effet au survol de chaque élément.
- **Le ciel qui s'efface** : le texte de l'ouverture monte et s'efface quand on commence à défiler (`.ciel-texte`, animation liée au défilement, ignorée par les navigateurs qui ne la connaissent pas).
- **Montrer au survol** : sur l'accueil, l'outil survolé dans la liste s'anime en grand à gauche (ordinateur seulement).
- **Déplier plutôt que remplacer** : une réponse se déplie sous la question (« Mythe ou réalité ? »), le contenu d'en dessous descend en douceur.
- `prefers-reduced-motion` est géré globalement. Un exercice minuté doit rester utilisable sans animation (compte à rebours en texte).

## Ton éditorial

- Tutoiement, phrases courtes, chaleureuses, jamais culpabilisantes. Valider d'abord (« c'est normal de… »), puis proposer un petit pas.
- **Écriture inclusive** avec le point médian : seul·e, ami·e, professionnel·le.
- **Jamais d'impasse** : chaque fin de parcours propose une suite. Un état vide = une phrase + une action.
- **Pas de faux chiffres, pas de fausse urgence**, pas de série à tenir (pas de « tu as perdu ta série »).
- **Respect de l'utilisateur** : dire combien de temps ça prend et ce qui arrive ensuite. Tout est facultatif sauf le strict nécessaire.
- **Données** : rappeler, là où c'est utile, que les écrits restent sur l'appareil.

## Sécurité émotionnelle

- « Urgence » est toujours dans l'en-tête, « Quitter » aussi sur mobile (Maj ×3 sur ordinateur). Ne pas les dupliquer dans les pages sauf à un moment pertinent, par exemple dans un bilan.
- Contenu difficile (deuil, idées noires) : une note d'avertissement repliable avant le contenu.
- Les écrans d'exercices et de crise sont **sourds** : fonds `indigo-deep` ou `paper`, peu de couleur, aucun son automatique.
