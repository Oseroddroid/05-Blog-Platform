# Reconstruction à trous — Projet 05

Exercice : recopie chaque fichier dans `reconstruction/` **sans regarder le code original**.
Les trous `[...]` sont des indices. Si tu bloques, lis l'explication correspondante dans `GUIDE.md`, puis réécris.

---

## 1. Validation — `backend/src/models/Post.js`

```js
export const CATEGORIES = ['Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre'];

export function validatePost(input, { partial = [...] } = {}) {
  const source = input && typeof input === 'object' ? input : [...];
  const errors = [...];
  const clean = [...];
  const has = (name) => Object.hasOwn(source, name);

  // title : absent autorisé en partial, sinon chaîne non vide et ≤ 120 caractères
  // author : chaîne non vide obligatoire
  // content : chaîne non vide obligatoire, ≥ 20 caractères
  // tags : tableau de chaînes, défaut [], trim puis retrait des vides
  // category : défaut 'Autre', sinon CATEGORIES.includes(...)
  // views / _id / timestamps : JAMAIS dans clean

  if (Object.keys(errors).length > 0) {
    const error = new Error('Données invalides');
    error.name = [...];
    error.status = [...];
    error.errors = [...];
    throw error;
  }
  return [...];
}
```

## 2. Contrôleur — `backend/src/controllers/postController.js`

```js
import { randomBytes } from 'node:crypto';
import { readPosts, writePosts } from '../config/db.js';
import { validatePost } from '../models/Post.js';

const ID_PATTERN = /[...]/;
const newId = () => randomBytes(12).toString('hex');

export async function getPosts(req, res) {
  const { search = '', tag = '', category = '', sort = '[...]' } = [...];
  let posts = await [...];

  if (search.trim()) {
    const needle = search.trim().[...]();
    posts = posts.filter((post) =>
      post.title.toLocaleLowerCase().includes(needle) ||
      post.content.toLocaleLowerCase().includes(needle)
    );
  }
  if (tag) posts = posts.filter((post) => [...]);
  if (category) posts = posts.filter((post) => [...]);

  const sorters = {
    recent: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    popular: [...],
    titre: [...],
  };
  posts.sort(sorters[sort] || [...]);

  res.status(200).json(posts);
}

export async function getPostById(req, res) {
  const { id } = [...];
  if (!ID_PATTERN.test(id)) return res.status(...).json(...);
  const posts = await readPosts();
  const index = posts.findIndex((item) => item._id === id);
  if (index === -1) return res.status(...).json(...);

  const countView = req.query.view !== '[...]';
  if (countView) {
    posts[index].views = (posts[index].views || [...]) + 1;
    posts[index].updatedAt = new Date().toISOString();
    await [...](posts);
  }
  res.status(200).json(posts[index]);
}
```

Complète ensuite `createPost` (validateBook → `validatePost`, `_id`, `views: 0`, 2 timestamps, `push`, `writePosts`), `updatePost` (`findIndex` + `validatePost(..., { partial: true })` + `{ ...ancien, ...clean, updatedAt }`) et `deletePost` (`splice`).

## 3. Middleware d'erreur — `backend/src/middleware/errorMiddleware.js`

```js
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = [...];
  next([...]);
}

export function errorHandler(err, req, res, next) {
  let status = err.status || [...];
  let message = err.message || 'Erreur serveur';

  if (err.name === 'ValidationError') { status = ...; message = ...; }

  res.status(status).json({ success: [...], status, message });
}
```

## 4. Application Express — `backend/src/app.js`

Ordre à respecter (écris les 7 étapes) :

```text
1. const app = express()
2. app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5174', ... }))
3. app.use(express.json())
4. app.get('/api/health', ...)
5. app.use('/api/posts', postRoutes)
6. app.use(notFound)
7. app.use(errorHandler)
```

## 5. Client HTTP — `frontend/src/api/posts.js`

```js
const BASE_URL = import.meta.env.VITE_API_URL || '[...]';

async function request(path = '/posts', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    [...options],
    headers: { 'Content-Type': 'application/json', ...(options.headers || [...]) },
  });
  const data = response.status === 204 ? null : await response.[...]();
  if (!response.ok) throw new Error(data?.[...] || `Erreur HTTP ${response.status}`);
  return data;
}

export function fetchPosts(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => [...])
  ).toString();
  return request(query ? `/posts?${query}` : '/posts');
}

export function fetchPost(id, { countView = true } = {}) {
  return request(`/posts/${id}${countView ? '' : '[...]'}`);
}
```

## 6. Contexte — `frontend/src/context/PostContext.jsx`

```js
const loadPosts = useCallback(async (params = {}) => {
  setLoading([...]);
  setError([...]);
  try { setPosts(await api.fetchPosts(params)); }
  catch (err) { setError([...]); }
  finally { setLoading([...]); }
}, [...] );

const addPost = useCallback(async (data) => {
  const created = await api.createPost(data);
  setPosts((prev) => [...]);
  return created;
}, []);

const editPost = useCallback(async (id, data) => {
  const updated = await api.updatePost(id, data);
  setPosts((prev) => prev.map((post) => post._id === id ? [...] : post));
  return updated;
}, []);

const removePost = useCallback(async (id) => {
  await api.deletePost(id);
  setPosts((prev) => prev.filter((post) => [...]));
}, []);
```

## 7. Debounce — `frontend/src/components/PostList.jsx`

```js
useEffect(() => {
  const timer = setTimeout(() => [...], 250);
  return () => [...];
}, [filters, loadPosts]);
```

## 8. Conversion des tags — `frontend/src/components/PostForm.jsx`

```js
// tableau -> chaîne pour l'input en édition
tags: post.tags.[...](', '),

// chaîne -> tableau avant envoi à l'API
tags: form.tags.[...](',').map((tag) => tag.[...]()).filter(Boolean),
```

---

## Vérification finale

Quand tu as terminé, relis `EXAMEN.md` et réponds sans regarder ni le projet original ni ta reconstruction. C'est seulement là que tu pourras considérer le projet 05 comme terminé.
