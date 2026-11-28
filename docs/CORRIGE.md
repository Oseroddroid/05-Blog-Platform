# Corrigé — Examen Projet 05

> À n'ouvrir **qu'après** avoir tenté l'examen sans regarder le code.

---

## Partie A — Compréhension

**1.** `dotenv.config()` lit le fichier `.env` et remplit `process.env`. S'il est appelé après, `process.env.PORT` est encore vide au moment où `app.listen()` le lit, et le serveur écouterait sur le mauvais port.

**2.** `400 Bad Request` = la requête est mal formée (ex. id `123`, contenu trop court, catégorie inconnue). `404 Not Found` = la requête est correcte mais la ressource n'existe pas (ex. `/api/posts/<id valide mais inexistant>`).

**3.** Express exécute les middlewares dans l'ordre. Si `notFound` arrive avant les routes, il intercepte **toutes** les requêtes et renvoie 404 avant que le routeur ne soit atteint.

**4.** `asyncHandler` enveloppe un contrôleur async, attrape le rejet de sa Promise et appelle `next(err)`. Express 4 ne capture pas automatiquement les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier resterait non gérée.

**5.** L'étalement se fait de gauche à droite : `...clean` doit venir **après** `...posts[index]`, sinon les anciennes valeurs écrasent les nouvelles et la réponse contient l'ancien article. `updatedAt` est ajouté après pour ne pas être écrasé. `_id` et `views` restent intacts car `clean` ne les contient pas.

**6.** En PUT, le formulaire n'envoie parfois qu'un seul champ. Avec `partial: true`, `validatePost` ignore les champs absents au lieu de les déclarer obligatoires ; il valide uniquement ceux qui sont envoyés.

**7.** On passe la recherche, le titre et le contenu en minuscules avec `toLocaleLowerCase()`, puis on utilise `.includes(needle)`. C'est l'équivalent de `$regex` + `$options: 'i'` : recherche partielle, insensible à la casse et aux accents.

**8.** `views` est un compteur géré par le serveur. Si `validatePost` le recopiait dans `clean`, un utilisateur pourrait envoyer `views: 999999` et tricher sur le tri « popular ». En excluant ce champ, on garantit que seul `getPostById` peut l'incrémenter.

**9.** `--watch` (Node) redémarre **tout le processus** backend à chaque changement. Le HMR de Vite remplace uniquement le module modifié dans le navigateur, sans perdre l'état de l'application React.

**10.** Le frontend utilise `post._id` dans ses liens et son `key`. Garder le format 24 hex évite de modifier une seule ligne du frontend ; `randomBytes(12).toString('hex')` produit exactement 24 caractères.

---

## Partie B — Prédiction

**11.** Statut **400**. `validatePost` collecte quatre erreurs et `errorHandler` concatène les messages dans l'ordre des champs :

```text
Le titre est obligatoire | Le contenu doit contenir au moins 20 caractères | Les tags doivent être un tableau | Catégorie invalide : 'Inconnu'
```

Format de réponse : `{ success: false, status: 400, message: "..." }`.
Détails : `content: "court"` fait 5 caractères (< 20) ; `tags: "react"` est une chaîne et non un tableau ; `"Inconnu"` n'appartient pas à `CATEGORIES`. Le champ `author` est valide et ne produit pas d'erreur.

**12.** Statut **400**, message `Identifiant invalide`. `ID_PATTERN.test('123')` renvoie `false` (il faut 24 caractères hexadécimaux). Le contrôleur court-circuite avant la lecture du fichier, donc ce n'est pas un 404.

**13.** Le navigateur bloque la réponse avec une erreur du type :

```text
Access to fetch at 'http://localhost:5002/...' from origin 'http://localhost:5174' has been blocked by CORS policy
```

La requête peut atteindre le serveur, mais `fetch` rejette la Promise : `PostContext` stocke le message dans `error` et aucun article n'apparaît.

**14.** `fetch` utilise ses valeurs par défaut : méthode `GET`, pas de corps. Donc `createPost` enverrait un **GET** sur `/api/posts` : le backend renverrait la liste des articles au lieu de créer un article. Le `Content-Type` seul ne suffit pas à choisir la méthode.

---

## Partie C — Écriture de mémoire

### 15. Validation `Post.js`

```js
export const CATEGORIES = ['Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre'];

function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError';
  error.status = 400;
  error.errors = errors;
  return error;
}

export function validatePost(input, { partial = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};
  const has = (name) => Object.hasOwn(source, name);

  if (!has('title')) {
    if (!partial) errors.title = { message: 'Le titre est obligatoire' };
  } else if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.title = { message: 'Le titre est obligatoire' };
  } else if (source.title.trim().length > 120) {
    errors.title = { message: 'Le titre ne peut pas dépasser 120 caractères' };
  } else {
    clean.title = source.title.trim();
  }

  if (!has('author')) {
    if (!partial) errors.author = { message: "L'auteur est obligatoire" };
  } else if (typeof source.author !== 'string' || !source.author.trim()) {
    errors.author = { message: "L'auteur est obligatoire" };
  } else {
    clean.author = source.author.trim();
  }

  if (!has('content')) {
    if (!partial) errors.content = { message: 'Le contenu est obligatoire' };
  } else if (typeof source.content !== 'string' || !source.content.trim()) {
    errors.content = { message: 'Le contenu est obligatoire' };
  } else if (source.content.trim().length < 20) {
    errors.content = { message: 'Le contenu doit contenir au moins 20 caractères' };
  } else {
    clean.content = source.content.trim();
  }

  if (!has('tags')) {
    if (!partial) clean.tags = [];
  } else if (!Array.isArray(source.tags)) {
    errors.tags = { message: 'Les tags doivent être un tableau' };
  } else if (!source.tags.every((tag) => typeof tag === 'string')) {
    errors.tags = { message: 'Chaque tag doit être une chaîne de caractères' };
  } else {
    clean.tags = source.tags.map((tag) => tag.trim()).filter(Boolean);
  }

  if (!has('category')) {
    if (!partial) clean.category = 'Autre';
  } else if (!CATEGORIES.includes(source.category)) {
    errors.category = { message: `Catégorie invalide : '${source.category}'` };
  } else {
    clean.category = source.category;
  }

  // views, _id et horodatages ne sont jamais recopiés depuis l'entrée.
  if (Object.keys(errors).length > 0) throw makeValidationError(errors);

  return clean;
}
```

### 16. Contrôleur `getPosts`

```js
export async function getPosts(req, res) {
  const { search = '', tag = '', category = '', sort = 'recent' } = req.query;
  let posts = await readPosts();

  if (search.trim()) {
    const needle = search.trim().toLocaleLowerCase();
    posts = posts.filter(
      (post) =>
        post.title.toLocaleLowerCase().includes(needle) ||
        post.content.toLocaleLowerCase().includes(needle)
    );
  }

  if (tag) posts = posts.filter((post) => post.tags.includes(tag));
  if (category) posts = posts.filter((post) => post.category === category);

  const sorters = {
    recent: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    popular: (a, b) => b.views - a.views,
    titre: (a, b) => a.title.localeCompare(b.title, 'fr'),
  };
  posts.sort(sorters[sort] || sorters.recent);

  res.status(200).json(posts);
}
```

### 17. `useEffect` avec debounce

```jsx
useEffect(() => {
  const timer = setTimeout(() => loadPosts(filters), 250);
  return () => clearTimeout(timer);
}, [filters, loadPosts]);
```

Points clés : `setTimeout`, délai 250 ms, `clearTimeout` dans la fonction de retour, dépendances `[filters, loadPosts]`.

### 18. Fonction `request`

```js
async function request(path = '/posts', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}
```

---

## Partie D — Débogage

**19.** Deux causes possibles :
- `loadPosts` n'est pas mémoïsé avec `useCallback`. Sa référence change à chaque rendu, donc le `useEffect` se relance immédiatement, remet `loading` à `true` en boucle. → l'entourer de `useCallback(..., [])`.
- `setLoading(false)` est placé dans le `try` après l'`await` au lieu d'être dans `finally` : en cas d'erreur, il n'est jamais exécuté. → le déplacer dans `finally`.
- (Autre cause recevable : le backend n'est pas démarré ou le port n'est pas 5002.)

**20.** La ligne fautive est `await writePosts([post])` : on n'écrit que le nouvel article. Il faut écrire le tableau complet :

```js
const posts = await readPosts();
posts.push(post);
await writePosts(posts);
```

**21.** Les vues ont été inscrites comme chaînes directement dans le JSON. JavaScript compare alors les chaînes caractère par caractère : `'100' < '20'`. Il faut stocker des nombres (le seed et `getPostById` écrivent des nombres). Correctif rapide : `popular: (a, b) => Number(b.views) - Number(a.views)`, puis réparer le fichier à la main.

**22.** Il manque le paramètre qui désactive le compteur :

```js
fetchPost(id, { countView: false })
```

Cette option ajoute `?view=0` à l'URL. Côté backend, `const countView = req.query.view !== '0'` évite alors l'incrément.

---

## Partie E — Explication orale

**23.** Trajet attendu (citation d'au moins 6 fichiers) :

1. L'utilisateur tape dans `SearchBar.jsx` → `onChange(name, value)` remonte à `PostList.jsx`.
2. `PostList.jsx` met à jour `filters` → `useEffect` avec debounce 250 ms appelle `loadPosts(filters)` du `PostContext.jsx`.
3. `PostContext.jsx` passe `true` à `setLoading`, puis appelle `fetchPosts(params)` de `api/posts.js`.
4. `api/posts.js` construit `GET /api/posts?search=react&sort=recent` avec `fetch` et les headers JSON.
5. `app.js` applique `cors` et `express.json()`, puis transmet à `postRoutes.js` monté sur `/api/posts`.
6. `postRoutes.js` appelle `getPosts` via `asyncHandler.js`.
7. `postController.js` lit `posts.json` avec `readPosts()`, filtre avec `filter()` (titre **ou** contenu), puis trie avec `sort()`.
8. `res.status(200).json(posts)` renvoie le tableau.
9. `api/posts.js` parse le JSON → `PostContext.jsx` fait `setPosts(...)` et `setLoading(false)`.
10. `PostList.jsx` se re-rend, mappe `PostCard.jsx` pour afficher la grille.

Points bonus : mentionner `notFound`/`errorHandler` en fin de chaîne, le nettoyage `clearTimeout` et le fait que `views` ne soit pas modifié par la liste (seul `GET /:id` compte les vues).

---

## Barème de décision

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet suivant |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §10 |
