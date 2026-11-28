# Guide ligne par ligne — Projet 05 : Blog Platform (React + Express + JSON)

> Objectif : après avoir lu ce guide, tu dois pouvoir refermer le fichier et **réécrire le projet** puis expliquer chaque instruction à l'oral.
> Convention utilisée dans les tableaux : `Code` = la ligne exacte, `Explication` = ce qu'elle fait et **pourquoi elle est là**.
> Les lignes vides et les séparateurs de commentaires ne sont pas répétés : ils servent seulement à aérer le fichier.

---

## 0. Comprendre le flux complet avant de lire le code

```text
Navigateur (React, port 5174)
   │  fetch("http://localhost:5002/api/posts?search=react&sort=popular")
   ▼
Express (port 5002)  →  route  →  contrôleur  →  fichier posts.json
   ▲                                                 │
   └────────────────── JSON ──────────────────────────┘
```

Ordre d'exécution d'une requête `GET /api/posts` :

1. `server.js` a ouvert le fichier JSON puis démarré Express.
2. `app.js` applique **cors**, puis **express.json()**, puis cherche une route.
3. `app.use('/api/posts', postRoutes)` transmet la suite à `postRoutes.js`.
4. `router.route('/').get(asyncHandler(getPosts))` appelle le contrôleur.
5. `getPosts()` lit le fichier, filtre avec `filter()`, trie avec `sort()`.
6. Le tableau JSON repasse par `res.json()` → `fetch()` → `setPosts()` dans React.
7. React recalcule le rendu et affiche les cartes de `PostCard`.

**Règle d'or :** le frontend ne touche JAMAIS au fichier de données. Il ne parle qu'à l'API HTTP.

---

# PARTIE BACKEND

## `backend/package.json`

| Code | Explication |
|---|---|
| `"name": "blog-platform-backend"` | Nom du paquet Node ( utile pour les logs et `npm`). |
| `"version": "1.0.0"` | Version sémantique du projet. |
| `"private": true"` | Interdit la publication accidentelle sur npm. |
| `"type": "module"` | Active les `import`/`export` natifs de Node. Sans ça, il faudrait `require()`. |
| `"description": "..."` | Description lisible dans le terminal. |
| `"dev": "node --watch server.js"` | `--watch` redémarre le serveur à chaque modification de fichier. |
| `"start": "node server.js"` | Démarrage normal, sans surveillance des fichiers. |
| `"seed": "node src/utils/seed.js"` | Script explicite pour remplir la base manuellement si besoin. |
| `"cors": "^2.8.5"` | Autorise le navigateur à appeler un autre port (5174 → 5002). |
| `"dotenv": "^16.6.1"` | Lit le `.env` et injecte les valeurs dans `process.env`. |
| `"express": "^4.21.2"` | Serveur HTTP + routage + middlewares. Le `^` autorise les mises à jour mineures. |
| `"node": ">=20"` | Documente la version minimale de Node requise (ici Node 24 fonctionne). |

> Il n'y a **que 3 dépendances**. `fs`, `path`, `url` et `crypto` sont des modules intégrés à Node : rien à installer.

## `backend/.env.example`

| Code | Explication |
|---|---|
| `# Copie ce fichier vers ".env"...` | Le fichier s'appelle `.env.example` car `.env` contient des valeurs locales et ne doit pas être versionné. |
| `PORT=5002` | Port d'écoute du backend, choisi pour ne pas confliter avec le projet 01 (5001). |
| `CORS_ORIGIN=http://localhost:5174` | Origine autorisée par CORS : l'URL du frontend Vite de ce projet. |
| Commentaire sur `posts.json` | Les données sont dans `backend/data/posts.json`, créé au premier lancement avec 6 articles de démo. |
| `Il n'y a aucun MongoDB...` | Rappel volontaire : aucun serveur de base de données à installer. |

## `backend/server.js`

| Code | Explication |
|---|---|
| `// Point d'entrée UNIQUE du backend.` | Commentaire d'intention : un seul fichier allume l'application. |
| `import dotenv from 'dotenv'` | Importe la librairie de lecture du fichier `.env`. |
| `import app from './src/app.js'` | Récupère l'application Express déjà configurée. Cette séparation permet de tester `app` sans ouvrir de port. |
| `import { connectDB } from './src/config/db.js'` | Importe la fonction d'ouverture du stockage JSON. |
| `dotenv.config()` | **Doit être appelé avant** de lire `process.env`, sinon les valeurs ne sont pas encore chargées. |
| `const PORT = process.env.PORT \|\| 5002` | Prend la valeur du `.env`, sinon 5002. `\|\|` = « ou » logique avec valeur de repli. |
| `await connectDB()` | Bloque le démarrage jusqu'à ce que le fichier de données soit prêt et rempli. `await` au niveau racine exige un module ES. |
| `app.listen(PORT, () => {...})` | Ouvre le port HTTP et exécute le callback une fois le serveur prêt. |
| `console.log(\`🚀 API blog démarrée...\`)` | Confirmation visuelle dans le terminal avec l'URL exacte. |
| `console.log(\`   Health check...\`)` | Donne directement l'URL de vérification rapide. |

## `backend/src/app.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Importe le framework. |
| `import cors from 'cors'` | Importe le middleware CORS. |
| `import postRoutes from './routes/postRoutes.js'` | Importe le routeur dédié aux articles. |
| `import { notFound, errorHandler } from ...` | Importe les deux middlewares de fin de chaîne. |
| `const app = express()` | Crée l'application : c'est une fonction middleware que l'on configure avec `.use()`. |
| `app.use(cors({...}))` | Ajoute les en-têtes `Access-Control-Allow-Origin` nécessaires au navigateur. Sans ça : erreur « CORS policy ». |
| `origin: process.env.CORS_ORIGIN \|\| 'http://localhost:5174'` | Origine autorisée, avec repli sur le port Vite de ce projet. |
| `methods: ['GET', 'POST', 'PUT', 'DELETE']` | Liste des verbes HTTP autorisés depuis le frontend. |
| `allowedHeaders: ['Content-Type']` | Autorise l'en-tête utilisé par `fetch` pour envoyer du JSON. |
| `app.use(express.json())` | Lit le corps de la requête, parse le JSON et remplit `req.body`. |
| `app.get('/api/health', ...)` | Route de santé : retourne `{ ok: true }`. Sert à vérifier rapidement que l'API répond. |
| `res.status(200).json({ ok: true, service: 'blog-api' })` | Code 200 + réponse JSON. `.json()` pose aussi le header `Content-Type: application/json`. |
| `app.use('/api/posts', postRoutes)` | **Montage** : toutes les routes du routeur sont préfixées par `/api/posts`. |
| `app.use(notFound)` | Après toutes les routes : si rien n'a répondu, on fabrique une erreur 404. |
| `app.use(errorHandler)` | Attrape toutes les erreurs transmises avec `next(err)` et renvoie un JSON propre. |
| `export default app` | Rend l'app importable par `server.js`. |

⚠️ **Ordre crucial** : si `notFound` était placé avant les routes, *toutes* les requêtes donneraient 404.

## `backend/src/config/db.js`

| Code | Explication |
|---|---|
| `import fs from 'node:fs/promises'` | API fichiers de Node, version Promise : toutes les méthodes sont `async`. Préfixe `node:` = module intégré. |
| `import path from 'node:path'` | Construit un chemin compatible avec tous les systèmes. |
| `import { fileURLToPath } from 'node:url'` | Transforme `import.meta.url` (une URL) en chemin disque. |
| `const currentDir = path.dirname(fileURLToPath(import.meta.url))` | En module ES, `__dirname` n'existe pas : on le recalcule. Ici = `backend/src/config`. |
| `export const DATA_FILE = path.resolve(currentDir, '../../data/posts.json')` | `..` deux fois remonte dans `backend/`, puis on descend dans `data/`. `path.resolve` donne un chemin absolu. |
| `export async function connectDB()` | Prépare le fichier avant d'accepter des requêtes. |
| `await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })` | Crée le dossier `data/` s'il manque. `recursive` évite une erreur s'il existe déjà (équivalent de `mkdir -p`). |
| `try { await fs.access(DATA_FILE) } catch { ... }` | `access()` réussit si le fichier existe ; sinon elle jette une erreur qu'on attrape pour le créer. |
| `await fs.writeFile(DATA_FILE, '[]\n', 'utf8')` | Premier lancement : on écrit un tableau JSON vide. |
| `const { seedPosts } = await import('../utils/seed.js')` | **Import dynamique** : on charge le seed seulement ici, ce qui évite un cycle `db.js → seed.js → db.js`. |
| `await seedPosts()` | Remplit le fichier avec 6 articles s'il est vide. |
| `console.log('✅ Stockage JSON prêt :', DATA_FILE)` | Trace le chemin réel : utile pour retrouver le fichier à supprimer en cas de reset. |
| `export async function readPosts()` | `fs.readFile` lit le texte, `JSON.parse` le transforme en tableau d'objets. |
| `const raw = await fs.readFile(DATA_FILE, 'utf8')` | `utf8` garantit que les accents français sont décodés correctement. |
| `return JSON.parse(raw)` | Convertit la chaîne JSON en valeur JavaScript (ici un tableau). |
| `export async function writePosts(posts)` | Sérialise et réécrit tout le fichier. |
| `const text = JSON.stringify(posts, null, 2) + '\n'` | `null` = pas de filtre ; `2` = indentation lisible ; `\n` finale pour un fichier propre. |
| `await fs.writeFile(DATA_FILE, text, 'utf8')` | Écrase tout le fichier avec la nouvelle version (pas d'append). |
| `export async function disconnectDB()` | Rien à fermer : un fichier n'a pas de connexion à libérer (contrairement à MongoDB). |

## `backend/src/models/Post.js`

| Code | Explication |
|---|---|
| `// "Modèle" de données...` | Commentaire d'intention : la validation remplace un schéma Mongoose. |
| `export const CATEGORIES = ['Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre']` | Liste fermée. `export` permet de la réutiliser. Elle garantit l'intégrité des données (ex-`enum`). |
| `function makeValidationError(errors)` | Fabrique une erreur avec `name = 'ValidationError'` et `status = 400` : format reconnu par `errorMiddleware`. |
| `const error = new Error('Données invalides')` | Message générique, remplacé ensuite par la concaténation des messages de champs. |
| `error.name = 'ValidationError'` | C'est ce nom que teste `errorHandler` pour renvoyer 400. |
| `error.status = 400` | Statut attaché à l'erreur (repli si le nom n'était pas reconnu). |
| `error.errors = errors` | Objet `{ champ: { message } }` ; le middleware en extrait tous les messages. |
| `return error` | On renvoie l'erreur construite au lieu de la jeter ici : c'est l'appelant qui décide. |
| `export function validatePost(input, { partial = false } = {})` | Valide et nettoie les données. `partial: true` = PUT, on ne vérifie que les champs envoyés. |
| `const source = input && typeof input === 'object' ? input : {}` | Protection : si `req.body` est absent ou n'est pas un objet, on part de `{}` au lieu de planter. |
| `const errors = {}` | On collecte **toutes** les erreurs avant de les renvoyer (meilleure expérience utilisateur). |
| `const clean = {}` | Objet ne contenant que les champs autorisés et nettoyés. |
| `const has = (name) => Object.hasOwn(source, name)` | Distingue « champ absent » de « champ présent mais vide ». `Object.hasOwn` évite les propriétés héritées. |
| `if (!has('title')) { if (!partial) errors.title = ... }` | En création le titre est obligatoire ; en mise à jour on l'ignore s'il n'est pas envoyé. |
| `typeof source.title !== 'string' \|\| !source.title.trim()` | Refuse un non-texte ou une chaîne faite d'espaces. `trim()` sert aussi à nettoyer. |
| `source.title.trim().length > 120` | Limite le nombre de caractères (ex-`maxlength`). |
| `clean.title = source.title.trim()` | On stocke la version sans espaces parasites. |
| Bloc `author` (même structure que `title`) | Auteur obligatoire, chaîne non vide, nettoyée au `trim()`. |
| `if (!has('content')) ...` | Contenu obligatoire en création, facultatif en PUT partiel. |
| `source.content.trim().length < 20` | Ex-`minlength` : un article trop court est refusé. |
| `errors.content = { message: 'Le contenu doit contenir au moins 20 caractères' }` | Message explicite, concaténé avec les autres par `errorHandler`. |
| `if (!has('tags')) { if (!partial) clean.tags = [] }` | Ex-`default` : un article sans tag reçoit un tableau vide. |
| `!Array.isArray(source.tags)` | Refuse une chaîne ou un objet : le contrat exige un vrai tableau. |
| `!source.tags.every((tag) => typeof tag === 'string')` | `every()` vérifie **chaque** élément ; un seul nombre suffit à refuser le tableau. |
| `source.tags.map((tag) => tag.trim()).filter(Boolean)` | On nettoie chaque tag puis on écarte les chaînes vides (`Boolean('')` vaut `false`). |
| `if (!has('category')) { if (!partial) clean.category = 'Autre' }` | Valeur par défaut en création ; en PUT on ne touche pas à la catégorie si elle est absente. |
| `!CATEGORIES.includes(source.category)` | Ex-`enum` : la valeur doit appartenir à la liste fermée. |
| `` errors.category = { message: `Catégorie invalide : '${source.category}'` } `` | Template literal : on renvoie la valeur fautive dans le message. |
| `// Remarque : 'views', '_id'...` | Sécurité : le compteur de vues et les identifiants ne sont jamais acceptés du client. |
| `if (Object.keys(errors).length > 0) throw makeValidationError(errors)` | S'il y a au moins une erreur, on jette : `asyncHandler` s'en charge. |
| `return clean` | Renvoie uniquement les champs autorisés — les champs injectés par un attaquant sont écartés. |
| `createdAt` / `updatedAt` | Pas générés ici : c'est le contrôleur qui les ajoute au moment de l'écriture (ex-`timestamps`). |

## `backend/src/controllers/postController.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Module intégré : génère des octets aléatoires pour les identifiants. |
| `import { readPosts, writePosts } from '../config/db.js'` | Accès au fichier JSON. |
| `import { validatePost } from '../models/Post.js'` | Contrat de validation des données. |
| `const ID_PATTERN = /^[0-9a-fA-F]{24}$/` | On garde le format d'un ObjectId MongoDB (24 hex) pour que le frontend n'ait rien à changer. |
| `const newId = () => randomBytes(12).toString('hex')` | 12 octets = 24 caractères hexadécimaux. |
| `const { search = '', tag = '', category = '', sort = 'recent' } = req.query` | Destructuration avec valeurs par défaut : `req.query` vient de l'URL (`?search=react`). |
| `let posts = await readPosts()` | On charge tout le fichier dans un tableau mutable local. |
| `if (search.trim())` | On n'ajoute le filtre que si l'utilisateur a réellement saisi quelque chose. |
| `const needle = search.trim().toLocaleLowerCase()` | On passe en minuscules pour une recherche insensible à la casse. `toLocaleLowerCase` gère les accents. |
| `post.title.toLocaleLowerCase().includes(needle) \|\| post.content...` | `filter()` garde les articles dont le titre **ou** le contenu contient la recherche (ex-`$or` + `$regex`). |
| `posts.filter((post) => post.tags.includes(tag))` | Filtre : le tag choisi doit être présent dans le tableau `tags`. |
| `posts.filter((post) => post.category === category)` | Filtre d'égalité exact, ajouté seulement si une catégorie est choisie. |
| `const sorters = {...}` | Dictionnaire de fonctions de comparaison pour `Array.sort()` (ex-`sortMap`). |
| `recent: (a, b) => new Date(b.createdAt) - new Date(a.createdAt)` | `sort()` attend un nombre : négatif = `a` avant `b`. Ici, le plus récent d'abord. |
| `popular: (a, b) => b.views - a.views` | Le plus grand compteur de vues d'abord (ordre décroissant). |
| `titre: (a, b) => a.title.localeCompare(b.title, 'fr')` | Tri alphabétique avec les règles de la langue française (accents bien ordonnés). |
| `posts.sort(sorters[sort] \|\| sorters.recent)` | Repli sécurisé si `sort` contient une valeur inconnue. |
| `res.status(200).json(posts)` | Renvoie le tableau au client. |
| `const { id } = req.params` | Lit le segment dynamique de l'URL `/api/posts/:id`. |
| `if (!ID_PATTERN.test(id))` | Ex-`ObjectId.isValid()` : un id mal formé donne 400 avant toute recherche. |
| `return res.status(400).json(...)` | `return` important : il arrête la fonction ici. |
| `const index = posts.findIndex((item) => item._id === id)` | Renvoie la position de l'article, ou `-1` s'il n'existe pas. On garde l'index car on va modifier l'élément. |
| `if (index === -1) return res.status(404)...` | 404 = ressource introuvable (différent de 400 = requête mal formée). |
| `const countView = req.query.view !== '0'` | Le formulaire d'édition passe `?view=0` : lire pour éditer ne doit pas compter comme une vue. |
| `posts[index].views = (posts[index].views \|\| 0) + 1` | `\|\| 0` protège contre un ancien article sans champ `views` (valeur `undefined`). |
| `posts[index].updatedAt = new Date().toISOString()` | On trace la date de dernière lecture (horodatage ISO). |
| `await writePosts(posts)` | Sans cette ligne, le compteur serait perdu au redémarrage. |
| `res.status(200).json(posts[index])` | Renvoie l'article **après** incrément : le frontend affiche le nouveau total. |
| `const clean = validatePost(req.body)` | Lève une `ValidationError` si une règle n'est pas respectée (ex-validation Mongoose). |
| `const now = new Date().toISOString()` | Horodatage au format ISO, utilisé pour `createdAt` et `updatedAt`. |
| `_id: newId()` | Identifiant unique au même format qu'avant. |
| `...clean` | Spread : étale les champs validés (titre, auteur, contenu, tags, catégorie). |
| `views: 0` | Compteur initial, fixé par le serveur : le client ne peut pas le choisir. |
| `posts.push(post)` | Ajoute l'article à la fin du tableau. |
| `await writePosts(posts)` | Réécrit tout le fichier avec la nouvelle version. |
| `res.status(201).json(post)` | 201 = Created (code correct après un POST). |
| `validatePost(req.body, { partial: true })` | Ex-`runValidators` : on valide seulement les champs envoyés. |
| `const updated = { ...posts[index], ...clean, updatedAt: ... }` | L'ordre compte : `clean` écrase les anciennes valeurs, mais `_id`, `views` et `createdAt` sont préservés. Ex-`new: true`. |
| `posts[index] = updated` | Remplace l'élément à sa position (pas besoin de `findByIdAndUpdate`). |
| `await writePosts(posts)` | Persiste la modification. |
| `res.status(200).json(updated)` | Renvoie la version modifiée. |
| `posts.splice(index, 1)` | Retire 1 élément à la position `index` (ex-`findByIdAndDelete`). |
| `res.status(200).json({ success: true, id })` | Confirmation simple que le frontend peut ignorer ou afficher. |

**À retenir :** les contrôleurs ne font **jamais** de `try/catch`. C'est `asyncHandler` qui s'en charge.

## `backend/src/middleware/asyncHandler.js`

| Code | Explication |
|---|---|
| `export const asyncHandler = (fn) => (req, res, next) => {...}` | Fonction d'ordre supérieur : elle reçoit un contrôleur et retourne un middleware Express. |
| `Promise.resolve(fn(req, res, next))` | Appelle le contrôleur et normalise le résultat en Promise (même s'il n'est pas async). |
| `.catch(next)` | En cas d'erreur, on la transmet à Express. C'est ce qui déclenche `errorHandler`. |
| Pourquoi ? | Express 4 ne capture **pas** les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier ferait planter le serveur. |

## `backend/src/middleware/errorMiddleware.js`

| Code | Explication |
|---|---|
| `export function notFound(req, res, next)` | Middleware classique à 3 paramètres. |
| `new Error(\`Route inconnue : ${req.method} ${req.originalUrl}\`)` | Template literal : on inclut la méthode et l'URL dans le message. |
| `error.status = 404` | On attache le code HTTP à l'erreur. |
| `next(error)` | Passer une erreur à `next()` dit à Express : « va au middleware d'erreur suivant ». |
| `export function errorHandler(err, req, res, next)` | **4 paramètres** : c'est ainsi qu'Express reconnaît un gestionnaire d'erreur. `next` est inutilisé mais obligatoire. |
| `console.error('❌ Erreur API :', err.message)` | Trace dans le terminal pour déboguer. |
| `let status = err.status \|\| 500` | Statut attaché par `notFound`, sinon 500 par défaut. |
| `let message = err.message \|\| 'Erreur serveur'` | Message générique si l'erreur n'en porte pas. |
| `if (err.name === 'ValidationError')` | Cas de `models/Post.js` : champ invalide → 400. |
| `Object.values(err.errors).map((e) => e.message).join(' \| ')` | `err.errors` est un objet ; on prend ses valeurs, puis les messages, puis on les concatène avec `\|`. |
| `res.status(status).json({ success: false, status, message })` | Format de réponse d'erreur **identique partout** : le frontend peut toujours lire `message`. |
| Pourquoi plus de 409 ? | Il n'y a pas d'index unique dans le fichier JSON, donc pas de code `11000` à traduire. Les ids mal formés sont renvoyés directement en 400 par le contrôleur. |

## `backend/src/routes/postRoutes.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Import. |
| `import { getPosts, getPostById, ... } from '../controllers/postController.js'` | Import des 5 contrôleurs. |
| `import { asyncHandler } from '../middleware/asyncHandler.js'` | Import du wrapper. |
| `const router = express.Router()` | Crée un mini-routeur indépendant. |
| `router.route('/').get(...).post(...)` | Chaînage : même URL `/`, deux verbes différents. |
| `router.route('/:id').get(...).put(...).delete(...)` | Même logique pour une ressource précise. |
| `:id` | Paramètre dynamique : il sera disponible dans `req.params.id`. |
| `export default router` | `app.js` le monte sur `/api/posts`. |

Tableau final des routes :

| Méthode | URL | Contrôleur | Succès |
|---|---|---|---|
| GET | `/api/posts` | `getPosts` | 200 + tableau |
| GET | `/api/posts/:id` | `getPostById` | 200 + article (vues +1) |
| POST | `/api/posts` | `createPost` | 201 + article créé |
| PUT | `/api/posts/:id` | `updatePost` | 200 + article modifié |
| DELETE | `/api/posts/:id` | `deletePost` | 200 + `{ success, id }` |

## `backend/src/utils/seed.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Génère les identifiants des articles de démo. |
| `import { readPosts, writePosts } from '../config/db.js'` | Lit et écrit le fichier. |
| `const DEMO_POSTS = [...]` | Tableau de 6 objets respectant le contrat (catégorie comprise dans `CATEGORIES`, contenu > 20 caractères). |
| `content: '...\n\n...'` | Deux paragraphes séparés par `\n\n` : `PostDetail` les affichera comme deux `<p>`. |
| `tags: ['react', 'javascript', 'débutant']` | Tableau de chaînes, exactement ce qu'attend `validatePost`. |
| `views: 142` | Valeurs différentes pour que le tri « popular » soit visible dès le premier lancement. |
| `let posts = []` | Point de départ avant lecture du fichier. |
| `try { posts = await readPosts() } catch { posts = [] }` | Si le fichier n'existe pas encore (appel direct de `npm run seed`), on part de zéro. |
| `if (posts.length > 0) return` | **Garde-fou** : on ne remplace jamais des données existantes. |
| `const now = Date.now()` | Timestamp unique de référence pour les 6 articles. |
| `DEMO_POSTS.map((post, index) => ({ _id: ..., ...post, createdAt, updatedAt }))` | Construit les 6 articles complets avec un id et des horodatages. |
| `new Date(now - index * 1000).toISOString()` | Décalage d'une seconde : le tri « recent » garde l'ordre de la liste. |
| `await writePosts(seeded)` | Écrit les 6 articles en une seule fois. |
| `console.log(\`🌱 ...\`)` | Confirmation du remplissage dans le terminal. |

---

# PARTIE FRONTEND

## `frontend/package.json`

| Code | Explication |
|---|---|
| `"name": "blog-platform-frontend"` | Nom du paquet frontend. |
| `"type": "module"` | Autorise les `import` dans `vite.config.js` et le JSX. |
| `"dev": "vite"` | Lance le serveur de développement avec Fast Refresh. |
| `"build": "vite build"` | Génère le dossier `dist/` optimisé pour la production. |
| `"preview": "vite preview"` | Sert localement la version compilée. |
| `"react": "^18.3.1"` | Bibliothèque UI. |
| `"react-dom": "^18.3.1"` | Pont entre React et le DOM du navigateur. |
| `"react-router-dom": "^6.30.1"` | Routage côté client (URLs sans rechargement). |
| `"vite": "^6.3.5"` | Bundler moderne : il sert les fichiers et compile le JSX. |
| `"@vitejs/plugin-react": "^4.7.0"` | Plugin qui active JSX + HMR dans Vite. |

## `frontend/index.html`

| Code | Explication |
|---|---|
| `<!doctype html>` | Déclare un document HTML5. |
| `<html lang="fr">` | Langue déclarée pour l'accessibilité et les moteurs de recherche. |
| `<meta charset="UTF-8" />` | Encodage des caractères (accents compris). |
| `<meta name="viewport" ...>` | Indispensable pour que la mise en page soit correcte sur mobile. |
| `<meta name="description" ...>` | Description affichée par les moteurs de recherche. |
| `<title>✍️ Mon Blog</title>` | Titre de l'onglet du navigateur. |
| `<div id="root"></div>` | **Point de montage** : React va injecter toute l'application ici. |
| `<script type="module" src="/src/main.jsx">` | `type="module"` autorise les `import` et charge Vite. |

## `frontend/vite.config.js`

| Code | Explication |
|---|---|
| `import { defineConfig } from 'vite'` | Helper qui fournit l'auto-complétion et la validation de la config. |
| `import react from '@vitejs/plugin-react'` | Import du plugin React. |
| `plugins: [react()]` | Active la transformation JSX et le rechargement à chaud. |
| `server.port = 5174` | Port choisi pour ce projet ; il doit correspondre à `CORS_ORIGIN` du backend. |
| `server.open = false` | Évite d'ouvrir automatiquement un navigateur (pratique en terminal). |

## `frontend/.env.example`

| Code | Explication |
|---|---|
| `# Adresse complète de l'API...` | On copie vers `.env.local` pour surcharger la valeur par défaut. |
| `VITE_API_URL=http://localhost:5002/api` | Préfixe `VITE_` obligatoire pour que Vite expose la variable au navigateur. |

## `frontend/src/main.jsx`

| Code | Explication |
|---|---|
| `import React from 'react'` | Nécessaire pour `<React.StrictMode>`. |
| `import ReactDOM from 'react-dom/client'` | API React 18 (remplace l'ancien `react-dom`). |
| `import { BrowserRouter } from 'react-router-dom'` | Fournit le contexte de routage à toute l'application. |
| `import App from './App.jsx'` | Composant racine. |
| `import { PostProvider } from './context/PostContext.jsx'` | Fournit le state global. |
| `import './styles.css'` | Import du CSS : Vite l'injecte dans la page. |
| `ReactDOM.createRoot(document.getElementById('root'))` | Sélectionne le `<div id="root">` et crée une racine React. |
| `.render(<React.StrictMode>...</React.StrictMode>)` | StrictMode active des contrôles en dev (effets appelés deux fois, détection d'effets de bord). |
| `<BrowserRouter>` | Doit entourer tous les composants qui utilisent `Link`, `useParams`, etc. |
| `<PostProvider>` | Doit entourer tous les composants qui utilisent `usePosts()`. |

**Ordre des fournisseurs** : `BrowserRouter` → `PostProvider` → `App`.

## `frontend/src/App.jsx`

| Code | Explication |
|---|---|
| `import { Routes, Route, Link } from 'react-router-dom'` | `Routes` = conteneur, `Route` = correspondance URL→composant, `Link` = lien interne utilisé par la 404. |
| `import Navbar ...` | Composant de layout. |
| `import PostList / PostDetail / PostForm ...` | Les trois composants-page (PostForm sert aux deux modes). |
| `function NotFound()` | Petite page 404 déclarée ici pour éviter un fichier supplémentaire. |
| `<div className="not-found">` | Conteneur stylé centered par CSS. |
| `<h1>404</h1>` | Code HTTP affiché. |
| `<Link to="/" className="btn">` | Donne toujours un chemin de sortie à l'utilisateur. |
| `<div className="app-shell">` | Conteneur flex pour coller le footer en bas. |
| `<Navbar />` | Barre commune affichée sur toutes les routes. |
| `<main className="container">` | Contenu principal, largeur limitée. |
| `<Route path="/" element={<PostList />} />` | Page d'accueil : la liste des articles. |
| `<Route path="/posts/:id" element={<PostDetail />} />` | `:id` est lu par `useParams()` dans la page. |
| `<Route path="/new" element={<PostForm mode="create" />} />` | On passe une **prop** pour choisir le mode du formulaire. |
| `<Route path="/edit/:id" element={<PostForm mode="edit" />} />` | Même composant, autre mode + un id. |
| `<Route path="*" element={<NotFound />} />` | `*` = joker : toute URL non reconnue. |
| `<footer className="footer">` | Pied de page commun. |

## `frontend/src/api/posts.js`

| Code | Explication |
|---|---|
| `const BASE_URL = import.meta.env.VITE_API_URL \|\| 'http://localhost:5002/api'` | URL de base de l'API, avec repli sur le port 5002. On ajoute `/posts` dans chaque fonction. |
| `async function request(path = '/posts', options = {})` | Paramètres par défaut : on peut appeler `request()` sans rien. |
| `await fetch(\`${BASE_URL}${path}\`, {...})` | Concaténation de l'URL de base et du chemin. |
| `...options` | Spread : on récupère `method`, `body` etc. |
| `'Content-Type': 'application/json'` | Indique au serveur que le corps est du JSON. |
| `...(options.headers \|\| {})` | Spread des en-têtes éventuels, avec `\|\| {}` pour éviter `undefined`. |
| **`...options` AVANT `headers`** | Ordre important : sinon un `headers` de `options` écraserait notre Content-Type. |
| `response.status === 204 ? null : await response.json()` | Pas de corps à parser sur un 204 No Content. |
| `if (!response.ok)` | `ok` vaut `false` pour tout statut ≥ 400. |
| `throw new Error(data?.message \|\| \`Erreur HTTP ${response.status}\`)` | `?.` = optional chaining : évite une erreur si `data` est `null`. On remonte le message du backend. |
| `return data` | Le JSON est renvoyé à l'appelant. |
| `new URLSearchParams(Object.entries(params).filter(([, value]) => value))` | Transforme `{search:'react', tag:''}` en `search=react` en ignorant les valeurs vides. |
| `.toString()` | Donne la chaîne finale `search=react&sort=popular`. |
| `return request(query ? \`/posts?${query}\` : '/posts')` | Ajoute la query string seulement si elle existe. |
| `export function fetchPost(id, { countView = true } = {})` | Deuxième paramètre optionnel : le formulaire d'édition passera `false`. |
| `` `/posts/${id}${countView ? '' : '?view=0'}` `` | `?view=0` dit au backend de ne pas incrémenter le compteur. |
| `JSON.stringify(post)` | Convertit l'objet JS en chaîne JSON pour le corps de la requête. |
| `export function fetchPosts / createPost / updatePost / deletePost` | Une fonction par endpoint. Toutes retournent une Promise. |

## `frontend/src/context/PostContext.jsx`

| Code | Explication |
|---|---|
| `createContext(null)` | Crée le contexte. `null` permet de détecter un composant utilisé hors du provider. |
| `export function PostProvider({ children })` | `children` = tous les composants enveloppés. |
| `useState([])` / `useState(true)` / `useState('')` | Trois états locaux : articles, chargement, erreur. |
| `useCallback(async (params = {}) => {...}, [])` | Mémoïse la fonction : `loadPosts` garde la même référence entre les rendus. Sans ça, le `useEffect` de `PostList` se relancerait en boucle. |
| `setLoading(true); setError('')` | On remet l'état à zéro avant chaque chargement. |
| `setPosts(await api.fetchPosts(params))` | On attend la réponse puis on remplace le tableau. |
| `catch (err) { setError(err.message) }` | On affiche le message d'erreur du backend. |
| `finally { setLoading(false) }` | Exécuté dans tous les cas : essentiel pour ne pas rester sur « Chargement… ». |
| `setPosts((prev) => [created, ...prev])` | Forme fonctionnelle de `setState` : on part de l'état **précédent**, donc pas de perte de données. |
| `prev.map((post) => (post._id === id ? updated : post))` | Remplace uniquement l'article concerné ; les autres gardent la même référence. |
| `prev.filter((post) => post._id !== id)` | Retire l'article supprimé. |
| **Immuabilité** | On ne fait jamais `posts.push()` : React détecte les changements par référence. |
| `useMemo(() => ({...}), [posts, loading, error, loadPosts, ...])` | Évite de recréer l'objet `value` à chaque rendu. |
| `<PostContext.Provider value={value}>` | Rend `value` accessible à tous les descendants. |
| `useContext(PostContext)` | Hook de lecture du contexte. |
| `if (!ctx) throw new Error(...)` | Erreur explicite si on oublie le provider : beaucoup plus simple à déboguer qu'un `undefined`. |

## `frontend/src/components/Navbar.jsx`

| Code | Explication |
|---|---|
| `import { Link, NavLink }` | `Link` = navigation sans rechargement ; `NavLink` = `Link` + état actif. |
| `<Link to="/" className="brand">` | Retour à la liste des articles. |
| `<span className="brand-icon">✍️</span>` | Emoji décoratif, sans image à charger. |
| `className={({ isActive }) => (isActive ? 'active' : '')}` | `NavLink` passe un objet avec `isActive` : on choisit la classe CSS en conséquence. |
| `end` sur le `NavLink` de `/` | Sans `end`, le lien serait actif sur **toutes** les URLs commençant par `/`. |
| `` `btn btn-small ${isActive ? 'btn-active' : ''}` `` | Le bouton « + Nouvel article » change de couleur sur la route `/new`. |

## `frontend/src/components/SearchBar.jsx`

| Code | Explication |
|---|---|
| `{ search, tag, sort, onChange }` | Props : valeurs contrôlées + callback de remontée. |
| `const { name, value } = event.target` | Le `name` de l'input sert de clé dans l'objet `filters`. |
| `onChange(name, value)` | Le parent met à jour son état ; le composant reste « contrôlé ». |
| `type="search" name="search"` | Champ de recherche dans le titre OU le contenu (côté backend). |
| `type="search" name="tag"` | Champ de filtre exact sur un tag. |
| `value={search}` / `value={tag}` / `value={sort}` | Les valeurs affichées viennent **uniquement** des props (source de vérité unique). |
| `<option value="recent">` / `popular` / `titre` | Ces valeurs sont envoyées telles quelles au backend et doivent correspondre à `sorters`. |
| `aria-label="..."` | Accessibilité : nom lisible par les lecteurs d'écran. |

## `frontend/src/components/CategoryFilter.jsx`

| Code | Explication |
|---|---|
| `const CATEGORIES = ['', 'Technologie', ...]` | Chaîne vide = « toutes les catégories » (envoyée au backend, elle est ignorée par `if (category)`). |
| `{ category, onChange }` | Valeur contrôlée + callback vers le parent. |
| `<label htmlFor="category">` | `htmlFor` doit être égal à l'`id` du select pour l'accessibilité. |
| `id="category" name="category"` | `id` pour le label, `name` pour la clé de filtre. |
| `onChange={(event) => onChange('category', event.target.value)}` | On remonte explicitement la clé `category` (pas de `name` générique ici). |
| `CATEGORIES.map((item) => <option key={item} ...>)` | `key` obligatoire pour les listes React. |
| `{item === '' ? 'Toutes les catégories' : item}` | Libellé lisible pour la valeur vide. |

## `frontend/src/components/PostCard.jsx`

| Code | Explication |
|---|---|
| `{ post, onDelete }` | Reçoit un article et éventuellement une fonction de suppression. |
| `post.content.length > 160 ? \`${post.content.slice(0, 160)}…\` : post.content` | Extrait court : `slice(0, 160)` coupe, `…` signale la coupure. |
| `new Date(post.createdAt).toLocaleDateString('fr-FR')` | Convertit l'ISO en date lisible `jj/mm/aaaa` française. |
| `<span className="badge">{post.category}</span>` | Pastille de catégorie. |
| `post.tags.map((tag) => <span className="tag" key={tag}>#{tag}</span>)` | Une étiquette par tag ; `key` = le tag lui-même (unique dans le tableau). |
| `{post.views} vue{post.views > 1 ? 's' : ''}` | Pluriel simple (une concaténation conditionnelle). |
| `<Link to={\`/posts/${post._id}\`}>` | URL dynamique construite avec un template literal. |
| `onClick={() => onDelete(post._id)}` | Flèche pour **ne pas appeler** la fonction immédiatement : on crée un callback. |
| `{onDelete && <button ...>}` | Le bouton n'apparaît que si la fonction est fournie. |

## `frontend/src/components/PostList.jsx`

| Code | Explication |
|---|---|
| `const { posts, loading, error, loadPosts, removePost } = usePosts()` | On consomme tout ce dont la page a besoin via le contexte. |
| `useState({ search: '', tag: '', category: '', sort: 'recent' })` | Un seul objet d'état pour les 4 filtres. |
| `useEffect(() => {...}, [filters, loadPosts])` | Se relance à chaque changement de `filters` ou de `loadPosts`. |
| `setTimeout(() => loadPosts(filters), 250)` | **Debounce** : on attend la fin de la frappe avant d'appeler l'API. |
| `return () => clearTimeout(timer)` | Nettoyage : annule le timer précédent et évite les appels en doublon. |
| `setFilters((prev) => ({ ...prev, [name]: value }))` | Met à jour un seul champ sans écraser les autres. |
| `window.confirm(...)` | Dialogue natif Oui/Annulé. |
| `if (!window.confirm(...)) return` | Sort si l'utilisateur annule. |
| `<SearchBar {...filters} onChange={handleFilterChange} />` | Spread des props : équivalent à `search={...} tag={...} sort={...}`. |
| `<CategoryFilter category={filters.category} onChange={...} />` | Le filtre catégorie utilise le même callback générique. |
| `loading ? ... : posts.length === 0 ? ... : ...` | Trois états d'affichage : chargement / vide / grille. |
| `posts.map((post) => <PostCard key={post._id} ...>)` | Transformation du tableau en JSX. |

## `frontend/src/components/PostDetail.jsx`

| Code | Explication |
|---|---|
| `const { id } = useParams()` | Lit `:id` dans l'URL. |
| `const [post, setPost] = useState(null)` | `null` = pas encore chargé (différent de « introuvable »). |
| `let cancelled = false` | Drapeau local à l'effet. |
| `fetchPost(id)` | Appel direct à l'API ; le backend incrémente les vues (valeur par défaut `countView: true`). |
| `.then(...).catch(...).finally(...)` | Chaîne de Promises : succès / erreur / toujours. |
| `if (!cancelled) setPost(data)` | Évite de mettre à jour l'état si l'utilisateur a déjà quitté la page. |
| `return () => { cancelled = true }` | Fonction de nettoyage de l'effet. |
| `}, [id])` | Recharge si l'id change (navigation d'un article à l'autre). |
| `if (loading) return <p>...</p>` | **Retours anticipés** : on sort avant le reste du composant. |
| `new Date(post.createdAt).toLocaleDateString('fr-FR')` | Date lisible dans l'en-tête. |
| `post.content.split('\n\n').filter(Boolean)` | Découpe le contenu en paragraphes et retire les entrées vides. |
| `.map((paragraph, index) => <p key={index}>{paragraph}</p>)` | Un `<p>` par paragraphe ; l'index sert de clé car les paragraphes n'ont pas d'id. |
| `<Link to={\`/edit/${post._id}\`}>` | Lien vers le formulaire pré-rempli. |

## `frontend/src/components/PostForm.jsx`

| Code | Explication |
|---|---|
| `{ mode }` | `'create'` ou `'edit'`, passé par `App.jsx`. |
| `const CATEGORIES = [...]` | Même liste que `models/Post.js` côté backend (duplication volontaire ici, à mutualiser plus tard). |
| `const EMPTY_FORM = {...}` | Valeurs initiales ; `tags` est une **chaîne** saisie par l'utilisateur. |
| `function Field({...})` déclaré **hors** de `PostForm` | Factorise le markup d'un champ. S'il était déclaré à l'intérieur, React le recréerait à chaque frappe → l'input perdrait le focus. |
| `const { id } = useParams()` | `undefined` en création, id de 24 caractères en édition. |
| `const navigate = useNavigate()` | Hook de redirection programmatique. |
| `const { addPost, editPost } = usePosts()` | Actions du contexte. |
| `useState(() => ({ ...EMPTY_FORM }))` | Initialiseur paresseux : l'objet n'est créé qu'une fois au montage. |
| `const [errors, setErrors] = useState({})` | Objet `{ champ: message }`. |
| `const [busy, setBusy] = useState(false)` | Empêche les doubles soumissions. |
| `const [loading, setLoading] = useState(mode === 'edit')` | En création, rien à charger donc `false` directement. |
| `if (mode !== 'edit') return` | Sortie anticipée dans l'effet : pas d'appel API inutile. |
| `fetchPost(id, { countView: false })` | `?view=0` : ouvrir le formulaire ne compte pas comme une lecture publique. |
| `.then((post) => setForm({...}))` | Pré-remplit le formulaire ; `post.tags.join(', ')` transforme le tableau en chaîne éditable. |
| `.catch((err) => setLoadError(err.message))` | Affiche un message si l'article n'existe pas. |
| `.finally(() => setLoading(false))` | Termine le chargement dans tous les cas. |
| `}, [mode, id])` | Recharge si on passe d'un article à l'autre sans quitter la page. |
| `const { name, value } = event.target` | Gestion générique : un seul `handleChange` pour 5 champs. |
| `setForm((prev) => ({ ...prev, [name]: value }))` | `[name]` = **clé calculée** : la propriété porte le nom du champ. |
| `function validate()` | Renvoie un objet d'erreurs. Objet vide = tout est valide. |
| `form.title.trim().length > 120` | Même limite que le backend (cohérence des messages). |
| `form.content.trim().length < 20` | Même minimum que le backend. |
| `event.preventDefault()` | Empêche le navigateur de recharger la page. |
| `if (Object.keys(found).length > 0) return` | Arrêt immédiat si des erreurs existent. |
| `form.tags.split(',').map((tag) => tag.trim()).filter(Boolean)` | `'react, node , js'` → `['react', 'node', 'js']` avant envoi. |
| `if (mode === 'create') await addPost(values); else await editPost(id, values)` | Une seule page, deux comportements. |
| `navigate('/')` | Retour à la liste après succès. Si l'API échoue, le `catch` empêche ce retour. |
| `catch (err) { setErrors({ submit: err.message }) }` | Erreur API (validation backend) affichée en bas du formulaire. |
| `{children \|\| <input ... />}` | Si on fournit un enfant (`select`, `textarea`), on l'utilise ; sinon un `input` standard. |
| `{error && <small ...>}` | Rendu conditionnel court-circuit : le message n'apparaît que s'il existe. |
| `noValidate` | Désactive la validation HTML native pour utiliser la nôtre. |
| `disabled={busy}` | Bouton désactivé pendant la requête. |
| `{busy ? 'Enregistrement…' : mode === 'create' ? ... : ...}` | Retour visuel immédiat avec libellé adapté au mode. |

## `frontend/src/styles.css` (ligne par ligne)

| Code | Explication |
|---|---|
| `/* Styles globaux — CSS pur... */` | Commentaire : aucun framework, chaque règle est lisible. |
| `/* 1. Réinitialisation et variables */` | Séparateur de section. |
| `:root {` | Sélecteur de la racine du document : les variables définies ici sont globales. |
| `--bg: #f7f5f1;` | Couleur de fond général (papier chaud). |
| `--surface: #ffffff;` | Couleur des cartes et panneaux. |
| `--ink: #22201d;` | Couleur du texte principal. |
| `--muted: #6f6a62;` | Couleur des textes secondaires. |
| `--accent: #2f6f5e;` | Vert forêt, couleur d'accentuation. |
| `--accent-dark: #235447;` | Version foncée pour le survol. |
| `--danger: #c8454f;` | Rouge pour la suppression et les erreurs. |
| `--border: #e5e0d7;` | Couleur des bordures discrètes. |
| `--radius: 14px;` | Rayon arrondi partagé. |
| `--shadow: 0 10px 30px rgba(34, 32, 29, 0.07);` | Ombre douce réutilisable. |
| `font-family: Georgia, 'Times New Roman', serif;` | Police serif : rendu « article » pour les titres et le contenu. |
| `color: var(--ink);` | Couleur de texte par défaut héritée par les enfants. |
| `background: var(--bg);` | Fond par défaut de la page. |
| `}` | Fin du bloc `:root`. |
| `* { box-sizing: border-box; }` | Le `padding` et la bordure comptent dans la largeur : les grilles débordent moins. |
| `body { margin: 0; min-height: 100vh; }` | Supprime la marge native et garantit une hauteur au moins égale à l'écran. |
| `h1, h2, h3 { margin: 0 0 .5rem; line-height: 1.2; }` | Espacement uniforme des titres et interlignage serré. |
| `p { margin: 0 0 1rem; color: var(--muted); font-family: system-ui, ...; }` | Paragraphes aérés, en police système plus lisible pour l'UI. |
| `a { color: var(--accent); }` | Couleur des liens texte. |
| `.container { width: min(1080px, 92%); margin-inline: auto; }` | Largeur max 1080px, 92% sur petit écran, centré automatiquement. |
| `/* 2. Structure */` | Séparateur de section. |
| `.app-shell { display: flex; flex-direction: column; min-height: 100vh; }` | Colonne flex pour coller le footer en bas même si la page est courte. |
| `main.container { flex: 1; padding: 2.5rem 0 4rem; }` | Le main prend toute la hauteur disponible, avec du padding vertical. |
| `.navbar {` | Barre de navigation. |
| `background: var(--surface);` | Fond blanc. |
| `border-bottom: 1px solid var(--border);` | Ligne de séparation basse. |
| `position: sticky;` | La barre reste visible quand on fait défiler. |
| `top: 0;` | Point d'ancrage du `sticky` en haut. |
| `z-index: 10;` | Place la barre au-dessus du contenu. |
| `}` | Fin du bloc. |
| `.navbar-inner {` | Contenu interne de la barre. |
| `display: flex;` | Les enfants sont alignés sur une ligne. |
| `align-items: center;` | Centrage vertical. |
| `justify-content: space-between;` | Marque à gauche, liens à droite. |
| `min-height: 68px;` | Hauteur minimale stable. |
| `}` | Fin du bloc. |
| `.brand {` | Logo + nom du blog. |
| `display: flex;` | L'emoji et le texte sont côte à côte. |
| `align-items: center;` | Centrage vertical. |
| `gap: .6rem;` | Espacement entre emoji et texte. |
| `font-weight: 800;` | Texte très gras. |
| `font-size: 1.2rem;` | Taille du nom. |
| `color: var(--ink);` | Couleur sombre. |
| `text-decoration: none;` | Pas de soulignement de lien. |
| `}` | Fin du bloc. |
| `.brand-icon { font-size: 1.5rem; }` | Emoji légèrement plus grand que le texte. |
| `.nav-links { display: flex; align-items: center; gap: 1.4rem; }` | Liens alignés avec un écart régulier. |
| `.nav-links > a:not(.btn) {` | Liens simples (hors bouton). |
| `color: var(--muted);` | Couleur discrète par défaut. |
| `text-decoration: none;` | Pas de soulignement. |
| `font-weight: 600;` | Gras intermédiaire. |
| `font-family: system-ui, sans-serif;` | Police UI plutôt que serif pour la navigation. |
| `}` | Fin du bloc. |
| `.nav-links > a.active { color: var(--accent); }` | La route courante est mise en valeur en vert. |
| `.footer {` | Pied de page. |
| `text-align: center;` | Texte centré. |
| `padding: 1.4rem;` | Espacement interne. |
| `border-top: 1px solid var(--border);` | Ligne de séparation haute. |
| `color: var(--muted);` | Texte discret. |
| `font-size: .85rem;` | Petite taille. |
| `background: var(--surface);` | Fond blanc. |
| `font-family: system-ui, sans-serif;` | Police UI. |
| `}` | Fin du bloc. |
| `/* 3. Boutons */` | Séparateur de section. |
| `.btn {` | Style de base des boutons et liens-boutons. |
| `display: inline-block;` | Accepte padding et hauteur comme un bloc. |
| `border: 0;` | Pas de bordure native. |
| `border-radius: 10px;` | Coins arrondis. |
| `background: var(--accent);` | Fond vert. |
| `color: white;` | Texte blanc, bon contraste. |
| `padding: .75rem 1.15rem;` | Espacement interne généreux. |
| `font: inherit;` | Hérite de la police du document. |
| `font-weight: 700;` | Texte gras. |
| `cursor: pointer;` | Curseur main au survol. |
| `text-decoration: none;` | Pas de soulignement pour les `<a>`. |
| `transition: background .15s, transform .15s;` | Animation douce au survol. |
| `}` | Fin du bloc. |
| `.btn:hover { background: var(--accent-dark); transform: translateY(-1px); }` | Survol : couleur foncée et léger soulèvement. |
| `.btn:disabled { opacity: .6; cursor: not-allowed; transform: none; }` | Pendant l'enregistrement : bouton grisé et non cliquable. |
| `.btn-small { padding: .45rem .7rem; font-size: .8rem; font-family: system-ui, sans-serif; }` | Variante compacte pour les cartes et la navbar. |
| `.btn-outline { background: transparent; color: var(--accent); border: 1px solid var(--accent); }` | Bouton « Lire l'article » : contour vert. |
| `.btn-outline:hover { background: var(--accent); color: white; }` | Inverse les couleurs au survol. |
| `.btn-ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); }` | Bouton « Modifier » discret. |
| `.btn-ghost:hover { background: var(--bg); color: var(--ink); }` | Léger changement au survol. |
| `.btn-danger { background: transparent; color: var(--danger); border: 1px solid #f0c9cc; }` | Bouton « Supprimer » en rouge. |
| `.btn-danger:hover { background: var(--danger); color: white; }` | Confirmation visuelle au survol. |
| `.btn-active { background: var(--accent-dark); }` | Marque le lien `/new` comme actif. |
| `/* 4. En-tête, recherche et catégorie */` | Séparateur de section. |
| `.page-header {` | Haut de page. |
| `display: flex;` | Titre et éventuel contenu sur une ligne. |
| `justify-content: space-between;` | Écarte les extrémités. |
| `align-items: flex-end;` | Alignement sur la ligne de base basse. |
| `margin-bottom: 1.5rem;` | Espace sous l'en-tête. |
| `}` | Fin du bloc. |
| `.page-header h1 { font-size: 2rem; }` | Titre principal bien visible. |
| `.page-header p { margin: 0; }` | Compteur d'articles sans marge parasite. |
| `.search-bar {` | Zone de recherche et de tri. |
| `display: grid;` | Disposition en grille. |
| `grid-template-columns: 1fr 1fr 180px;` | Recherche large, tag large, tri étroit. |
| `gap: .75rem;` | Espacement entre colonnes. |
| `margin-bottom: 1rem;` | Espace avant le filtre catégorie. |
| `}` | Fin du bloc. |
| `.category-filter {` | Ligne du select de catégorie. |
| `display: flex;` | Label et select sur une ligne. |
| `align-items: center;` | Centrage vertical. |
| `gap: .75rem;` | Espacement label/select. |
| `margin-bottom: 1.8rem;` | Espace avant la grille. |
| `}` | Fin du bloc. |
| `.category-filter label {` | Label du filtre. |
| `font: 700 .85rem system-ui, sans-serif;` | Police courte et grasse. |
| `color: var(--muted);` | Couleur discrète. |
| `}` | Fin du bloc. |
| `.search-bar input,` | Premier sélecteur du groupe de champs. |
| `.search-bar select,` | Deuxième sélecteur. |
| `.category-filter select,` | Troisième sélecteur. |
| `.field input,` | Quatrième sélecteur. |
| `.field select,` | Cinquième sélecteur. |
| `.field textarea {` | Sixième sélecteur : ouverture du bloc commun. |
| `width: 100%;` | Le champ occupe toute la largeur disponible. |
| `padding: .75rem .9rem;` | Espacement interne. |
| `border: 1px solid var(--border);` | Bordure discrète. |
| `border-radius: 10px;` | Coins arrondis. |
| `background: var(--surface);` | Fond blanc. |
| `color: var(--ink);` | Texte sombre. |
| `font: inherit;` | Hérite de la police. |
| `font-family: system-ui, sans-serif;` | Police UI pour les formulaires. |
| `}` | Fin du bloc commun. |
| `.search-bar input:focus,` | État focus du premier champ. |
| `.search-bar select:focus,` | État focus du tri. |
| `.category-filter select:focus,` | État focus du filtre catégorie. |
| `.field input:focus,` | État focus des champs texte. |
| `.field select:focus,` | État focus du select du formulaire. |
| `.field textarea:focus {` | État focus du textarea : ouverture du bloc. |
| `outline: 2px solid rgba(47, 111, 94, .35);` | Anneau de focus semi-transparent (accessibilité). |
| `border-color: var(--accent);` | Bordure verte au focus. |
| `}` | Fin du bloc focus. |
| `/* 5. Grille d'articles */` | Séparateur de section. |
| `.post-grid {` | Grille des cartes. |
| `display: grid;` | Disposition en grille. |
| `grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));` | Autant de colonnes que possible, chaque carte ≥ 280px. |
| `gap: 1.2rem;` | Espacement entre cartes. |
| `}` | Fin du bloc. |
| `.post-card {` | Carte d'article. |
| `background: var(--surface);` | Fond blanc. |
| `border: 1px solid var(--border);` | Bordure discrète. |
| `border-left: 4px solid var(--accent);` | Liseré vert à gauche pour identifier la carte. |
| `border-radius: var(--radius);` | Coins arrondis partagés. |
| `box-shadow: var(--shadow);` | Ombre douce. |
| `display: flex;` | Contenu en flex. |
| `flex-direction: column;` | Empilement vertical. |
| `}` | Fin du bloc. |
| `.post-card-body { padding: 1.25rem; display: flex; flex-direction: column; flex: 1; }` | Corps de carte : colonne flex qui occupe toute la hauteur. |
| `.post-card-body h3 { font-size: 1.2rem; }` | Titre d'article lisible. |
| `.author { font-size: .85rem; margin-bottom: .6rem; }` | Nom de l'auteur en petit. |
| `.excerpt { font-size: .92rem; line-height: 1.6; }` | Extrait aéré. |
| `.badge {` | Pastille de catégorie. |
| `align-self: flex-start;` | La pastille ne s'étire pas dans la carte. |
| `font-size: .7rem;` | Petite taille. |
| `font-weight: 700;` | Texte gras. |
| `text-transform: uppercase;` | Majuscules pour l'effet « étiquette ». |
| `letter-spacing: .04em;` | Espacement léger entre lettres. |
| `color: var(--accent);` | Texte vert. |
| `background: #eaf3ef;` | Fond vert très clair. |
| `border-radius: 999px;` | Forme complètement arrondie. |
| `padding: .25rem .55rem;` | Espacement interne minimal. |
| `margin-bottom: .6rem;` | Espace sous la pastille. |
| `font-family: system-ui, sans-serif;` | Police UI. |
| `}` | Fin du bloc. |
| `.tag-list { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: .8rem; }` | Tags alignés, passent à la ligne si besoin. |
| `.tag {` | Étiquette de tag. |
| `font: 600 .75rem system-ui, sans-serif;` | Police courte et demi-grasse. |
| `color: var(--accent);` | Texte vert. |
| `background: #eaf3ef;` | Fond vert clair. |
| `border-radius: 999px;` | Pilule arrondie. |
| `padding: .2rem .5rem;` | Espacement interne. |
| `}` | Fin du bloc. |
| `.meta { font-size: .8rem; margin-top: auto; }` | Date et vues poussées en bas de la carte. |
| `.card-actions { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .8rem; }` | Boutons de carte, retour à la ligne sur mobile. |
| `/* 6. Messages */` | Séparateur de section. |
| `.alert { padding: .9rem 1rem; border-radius: 10px; margin-bottom: 1rem; }` | Cadre de message générique. |
| `.alert-error { background: #ffecee; color: #9b2230; border: 1px solid #f6c8cd; }` | Variante rouge pour les erreurs. |
| `.empty-state { text-align: center; padding: 3rem; color: var(--muted); }` | Message « chargement » ou « aucun résultat ». |
| `/* 7. Formulaire */` | Séparateur de section. |
| `.form-page { max-width: 720px; margin-inline: auto; }` | Formulaire centré et pas trop large. |
| `.form-subtitle { margin-bottom: 1.5rem; }` | Espace sous le sous-titre. |
| `.post-form {` | Cadre du formulaire. |
| `background: var(--surface);` | Fond blanc. |
| `border: 1px solid var(--border);` | Bordure discrète. |
| `border-radius: var(--radius);` | Coins arrondis. |
| `padding: 1.5rem;` | Espacement interne. |
| `box-shadow: var(--shadow);` | Ombre douce. |
| `display: grid;` | Champs empilés en grille. |
| `gap: 1rem;` | Espacement entre champs. |
| `}` | Fin du bloc. |
| `.field { display: grid; gap: .35rem; font-size: .88rem; font-weight: 700; font-family: system-ui, sans-serif; }` | Label au-dessus du champ, espacement régulier. |
| `.field textarea { resize: vertical; }` | L'utilisateur peut agrandir la zone de texte en hauteur. |
| `.field-error { color: var(--danger); font-weight: 600; }` | Message d'erreur de champ en rouge. |
| `/* 8. Détail d'un article */` | Séparateur de section. |
| `.back-link {` | Lien de retour. |
| `display: inline-block;` | Accepte les marges verticales. |
| `margin-bottom: 1.5rem;` | Espace sous le lien. |
| `color: var(--accent);` | Lien vert. |
| `text-decoration: none;` | Pas de soulignement. |
| `font-weight: 700;` | Texte gras. |
| `font-family: system-ui, sans-serif;` | Police UI. |
| `}` | Fin du bloc. |
| `.detail { max-width: 780px; margin-inline: auto; }` | Article centré, largeur de lecture confortable. |
| `.detail-header {` | Bloc titre / métadonnées. |
| `background: var(--surface);` | Fond blanc. |
| `border: 1px solid var(--border);` | Bordure discrète. |
| `border-radius: var(--radius);` | Coins arrondis. |
| `padding: 2rem;` | Espacement interne généreux. |
| `box-shadow: var(--shadow);` | Ombre douce. |
| `}` | Fin du bloc. |
| `.detail-header h1 { font-size: 2.4rem; }` | Grand titre d'article. |
| `.detail-author { font-size: 1.1rem; }` | Auteur bien lisible. |
| `.detail-meta { font-size: .9rem; }` | Date et nombre de vues en petit. |
| `.detail-content {` | Corps de l'article. |
| `background: var(--surface);` | Fond blanc. |
| `border: 1px solid var(--border);` | Bordure discrète. |
| `border-radius: var(--radius);` | Coins arrondis. |
| `padding: 2rem;` | Espacement interne. |
| `margin: 1.5rem 0;` | Espace avant et après le bloc. |
| `}` | Fin du bloc. |
| `.detail-content p { line-height: 1.85; font-size: 1.05rem; color: var(--ink); }` | Paragraphes très lisibles, en serif héritée. |
| `.not-found { text-align: center; padding: 5rem 1rem; }` | Page 404 centrée et aérée. |
| `.not-found h1 { font-size: 4rem; color: var(--accent); }` | Gros « 404 » vert. |
| `/* 9. Responsive */` | Séparateur de section. |
| `@media (max-width: 760px) {` | Règles actives seulement sur petit écran. |
| `.search-bar { grid-template-columns: 1fr; }` | Recherche, tag et tri empilés. |
| `.post-grid { grid-template-columns: 1fr; }` | Une seule colonne de cartes. |
| `.post-card-body { padding: 1rem; }` | Moins de padding sur mobile. |
| `.detail-header, .detail-content { padding: 1.25rem; }` | Blocs d'article plus compacts. |
| `.detail-header h1 { font-size: 1.8rem; }` | Titre réduit pour éviter le débordement. |
| `.nav-links { gap: .7rem; }` | Liens de navigation resserrés. |
| `}` | Fin de la media query. |

## Scripts PowerShell

| Fichier / ligne | Explication |
|---|---|
| `start.ps1` : `$root = $PSScriptRoot` | Récupère le dossier du script, même s'il est lancé depuis ailleurs. |
| `$backendCmd = "cd '$root\backend'; npm run dev"` | Commande exécutée dans la fenêtre backend. |
| `$frontendCmd = "cd '$root\frontend'; npm run dev"` | Commande exécutée dans la fenêtre frontend. |
| `Start-Process powershell -ArgumentList '-NoExit', '-Command', ...` | Ouvre une nouvelle fenêtre qui reste ouverte après le démarrage. |
| `-WindowTitle 'API - port 5002'` | Titre explicite pour distinguer les deux fenêtres. |
| `Write-Host "Ouvre http://localhost:5174..."` | Rappel de l'URL à ouvrir. |
| `status.ps1` : `$backendCheck = @('express', 'cors', 'dotenv')` | Paquets dont on vérifie la présence côté backend. |
| `$frontendCheck = @('vite', 'react', 'react-dom', 'react-router-dom')` | Paquets vérifiés côté frontend. |
| `Test-Path ... node_modules\$module\package.json` | Teste l'installation réelle du paquet, pas seulement le dossier. |
| `Get-NetTCPConnection -State Listen ... -in @(5002, 5174)` | Liste les ports en écoute qui nous intéressent. |
| `Get-Process node` | Affiche les processus Node actifs avec leur PID. |

---

## Checklist « je sais réécrire le projet »

Coche chaque item sans regarder le code :

- [ ] Je sais pourquoi `dotenv.config()` doit être appelé avant `app.listen()`.
- [ ] Je sais expliquer la différence entre `400`, `404` et `500`.
- [ ] Je sais filtrer un tableau avec `filter()` et le trier avec `sort()`.
- [ ] Je sais expliquer pourquoi l'ordre des spreads compte dans `{ ...ancien, ...clean }`.
- [ ] Je sais pourquoi `asyncHandler` existe (Express 4).
- [ ] Je sais expliquer le chemin d'une requête du navigateur jusqu'au fichier `posts.json`.
- [ ] Je sais dire pourquoi `views` n'est jamais accepté par `validatePost`.
- [ ] Je sais expliquer `?view=0` et son lien avec `fetchPost(id, { countView: false })`.
- [ ] Je sais différencier `useState`, `useEffect`, `useCallback`, `useMemo` et `useContext`.
- [ ] Je sais expliquer le debounce et la fonction de nettoyage de `useEffect`.
- [ ] Je sais pourquoi on ne modifie jamais un état avec `push()`.
- [ ] Je sais expliquer le optional chaining `data?.message`.
- [ ] Je sais pourquoi `{...options}` est placé avant `headers` dans `fetch`.
- [ ] Je sais convertir une chaîne de tags en tableau avec `split().map().filter()`.
- [ ] Je sais pourquoi `Field` est déclaré hors de `PostForm` (focus clavier).

Si un item coince → relis la ligne correspondante dans le tableau, puis recopie le fichier **de mémoire** dans un dossier `reconstruction/`.
