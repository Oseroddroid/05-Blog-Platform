# Script d'explication orale — Projet 05 (5 à 7 minutes)

À réciter **sans regarder le code**. Les phrases en italique sont les transitions.

**Durée totale : environ 6 min 45.**

---

## 1. Présentation générale (30 s)

> « Ce projet est une plateforme de blog de type Medium, full-stack. Le frontend React tourne sur le port 5174, le backend Express sur le port 5002, et les données sont dans un simple fichier JSON, `backend/data/posts.json`. Le backend expose cinq routes REST pour le CRUD des articles, avec recherche, filtres par tag et catégorie, tris et compteur de vues. Le frontend consomme ces routes via un client fetch centralisé et stocke les articles dans un Context React. »

*« Je vais d'abord présenter le backend, de bas en haut, puis le frontend. »*

## 2. Le contrat de données — `models/Post.js` (45 s)

> « Je commence par la validation, parce que c'est le contrat du projet. La fonction `validatePost` reçoit les données et renvoie un objet `clean` qui ne contient que les champs autorisés. Un article a un titre et un auteur requis, un contenu d'au moins 20 caractères, un tableau de tags de chaînes, une catégorie choisie dans une liste fermée de six valeurs, avec « Autre » par défaut. Je fais un `trim` sur les champs texte et j'écarte les tags vides après nettoyage.
> Point important : `views`, `_id` et les horodatages ne sont **jamais** recopiés depuis l'entrée. Le compteur de vues appartient au serveur, sinon un utilisateur pourrait tricher sur le tri « popular ».
> Le paramètre `partial: true` permet de n'envoyer qu'un seul champ lors d'une mise à jour. Si une règle est violée, je jette une erreur `ValidationError` avec un objet `errors`, exactement au format attendu par le middleware d'erreur. »

*« Une fois le contrat défini, je peux écrire la logique qui lit et écrit le fichier. »*

## 3. Les contrôleurs — `controllers/postController.js` (1 min 15)

> « J'ai cinq contrôleurs. `getPosts` lit `req.query`, charge le fichier avec `readPosts`, puis filtre le tableau avec `filter()` : la recherche passe en minuscules avec `toLocaleLowerCase` et utilise `includes()` sur le titre **ou** le contenu. Je filtre aussi par tag avec `tags.includes(tag)` et par catégorie avec une égalité exacte, puis je traduis le paramètre de tri grâce à un dictionnaire de fonctions de comparaison : `recent` sur `createdAt`, `popular` sur `views`, `titre` avec `localeCompare(..., 'fr')`. Il y a un repli sécurisé sur « recent ».
>
> Pour un id, je vérifie d'abord le format avec une regex de 24 caractères hexadécimaux, sinon je réponds 400. Je cherche ensuite avec `findIndex`.
>
> `getPostById` a une responsabilité supplémentaire : il incrémente `views`, met à jour `updatedAt` et réécrit le fichier. Le formulaire d'édition appelle `fetchPost(id, { countView: false })`, ce qui ajoute `?view=0` : modifier un article ne doit pas compter comme une lecture publique.
>
> La création appelle `validatePost`, ajoute `_id` généré avec `randomBytes(12)`, `views: 0`, les deux horodatages, pousse l'article dans le tableau puis réécrit le fichier, et renvoie 201. La mise à jour valide avec `partial: true`, puis reconstruit l'objet avec `{ ...ancien, ...clean, updatedAt }` — l'ordre des spreads est essentiel, sinon on renvoie l'ancienne version. La suppression utilise `splice`. »

*« Mais ces fonctions sont asynchrones : qui attrape leurs erreurs ? »*

## 4. Le wrapper et les erreurs — `middleware/` (45 s)

> « `asyncHandler` enveloppe le contrôleur, appelle sa Promise et transmet le rejet à `next`. C'est nécessaire avec Express 4, qui ne capture pas les erreurs des fonctions async automatiquement.
>
> Dans `errorMiddleware`, j'ai deux middlewares. `notFound` fabrique une erreur 404 avec la méthode et l'URL, puis appelle `next`. `errorHandler`, lui, a quatre paramètres — c'est comme ça qu'Express le reconnaît. Quand l'erreur porte le nom `ValidationError`, il concatène tous les messages de `err.errors` et renvoie 400. Sinon il garde le statut attaché à l'erreur, ou 500 par défaut. Il renvoie toujours le même format JSON avec un champ `message`, ce qui simplifie le frontend. »

*« Il reste à assembler tout ça et à démarrer. »*

## 5. Assemblage et démarrage — `app.js`, `server.js`, `config/db.js` (45 s)

> « `app.js` configure Express dans un ordre précis : CORS d'abord pour autoriser le port 5174, puis `express.json` pour remplir `req.body`, puis une route de santé, puis le montage du routeur sur `/api/posts`, et enfin les deux middlewares d'erreur **à la toute fin**. Si `notFound` était avant les routes, tout serait 404.
>
> `routes/postRoutes.js` ne contient aucune logique : juste cinq associations verbe + chemin + contrôleur.
>
> `config/db.js` reconstruit le chemin absolu vers `data/posts.json` avec `import.meta.url` et `path.resolve`. `connectDB` crée le dossier avec `fs.mkdir({ recursive: true })`, crée le fichier s'il n'existe pas, puis appelle `seedPosts` via un import dynamique pour éviter un cycle d'imports. Le seed insère six articles de démo en français, avec des nombres de vues différents pour que le tri soit visible immédiatement. `readPosts` fait `JSON.parse`, `writePosts` fait `JSON.stringify` avec une indentation de 2.
>
> `server.js` appelle `dotenv.config` en premier, attend `connectDB` avec `await`, puis `app.listen` sur 5002. »

*« Passons maintenant au client. »*

## 6. Le client HTTP et l'état — `api/posts.js`, `PostContext.jsx` (1 min 15)

> « Toutes les requêtes passent par `api/posts.js`. La fonction `request` centralise fetch, les headers JSON, la lecture de la réponse et la gestion de `response.ok`. La garde sur le statut 204 évite de parser un corps vide. Le spread de `options` est placé **avant** `headers` pour que notre Content-Type ne soit pas écrasé. `fetchPosts` construit la query string avec `URLSearchParams` en ignorant les valeurs vides, et `fetchPost` gère le paramètre `countView`.
>
> Le contexte React détient trois états : posts, loading et error. `loadPosts` est mémoïsé avec `useCallback` — c'est important, sinon sa référence changerait à chaque rendu et le `useEffect` de `PostList` tournerait en boucle. Les actions add, edit et remove utilisent des mises à jour immuables avec les formes fonctionnelles de setState : je remplace le tableau avec spread, map ou filter, jamais avec push. Le tout est exposé via `useMemo` et consommé par le hook `usePosts`. »

*« Comment les composants utilisent-ils tout ça ? »*

## 7. La liste et le formulaire — `PostList.jsx`, `PostForm.jsx` (1 min)

> « `PostList` garde les filtres dans un objet `search`, `tag`, `category`, `sort`. Un `useEffect` avec un debounce de 250 ms appelle `loadPosts` après la dernière frappe, et la fonction de retour annule le timer précédent. J'affiche trois états : chargement, liste vide, ou grille de `PostCard`. Chaque carte montre un extrait, les tags, la date et les vues.
>
> `PostDetail`, lui, appelle l'API directement pour montrer l'autre approche : il découpe le contenu sur `\n\n` pour afficher un paragraphe par `<p>`, et un drapeau `cancelled` évite de modifier l'état après avoir quitté la page.
>
> Le formulaire est partagé entre l'ajout et l'édition grâce à une prop `mode`. Les champs sont contrôlés : leur valeur vient de l'état et `handleChange` la met à jour avec une clé calculée. La validation côté client évite un aller-retour réseau. Le composant `Field` est défini en dehors de `PostForm` pour ne pas perdre le focus à chaque frappe. Enfin, je convertis la chaîne de tags en tableau avec `split(',').map(trim).filter(Boolean)` avant l'envoi, et je charge l'article existant avec `?view=0` en mode édition. »

*« Pour finir, le routage et le style. »*

## 8. Routage, style, vérification (30 s)

> « `main.jsx` monte l'application dans le div root, avec `BrowserRouter` puis `PostProvider` autour de `App`. `App.jsx` déclare cinq routes, dont une route joker pour la page 404. Le CSS utilise des variables dans `:root`, une police serif pour le côté « article » et une grille responsive avec `minmax`.
>
> Le projet est vérifié par un examen en cinq parties qui teste la compréhension, la prédiction de comportement, l'écriture de mémoire, le débogage et cette explication orale. »

---

## Questions que l'examinateur peut poser et réponses courtes

| Question | Réponse en une phrase |
|---|---|
| Pourquoi CORS ? | Le navigateur bloque sinon les appels du port 5174 vers le port 5002. |
| Pourquoi un fichier JSON ? | Aucun serveur de base à installer, et les données survivent au redémarrage. |
| Différence 400 / 404 ? | 400 = entrée invalide ; 404 = ressource absente. |
| Pourquoi useCallback ? | Pour garder une référence stable et éviter les effets en boucle. |
| Pourquoi le debounce ? | Pour ne pas envoyer une requête à chaque caractère. |
| Pourquoi l'ordre des spreads en PUT ? | `...clean` doit écraser l'ancien objet, pas l'inverse. |
| Pourquoi `Field` hors de `PostForm` ? | Sinon l'input est remonté à chaque frappe et perd le focus. |
| Pourquoi `views` n'est-il pas validé ? | Pour empêcher l'utilisateur de tricher sur le tri « popular ». |
| À quoi sert `?view=0` ? | À ne pas compter la lecture du formulaire d'édition comme une vue. |
| Où sont les données ? | Dans `backend/data/posts.json`, créé avec 6 articles au premier lancement. |
| Pourquoi `partial: true` ? | Pour ne valider que les champs réellement envoyés dans un PUT. |
