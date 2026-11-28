# Fiches de synthèse — Projet 05 : Blog Platform React + Express + JSON

## 1. Vue d'architecture

```mermaid
flowchart LR
    U[Utilisateur] -->|clic / saisie| R[React<br/>port 5174]
    R -->|fetch JSON| A[Express<br/>port 5002]
    A --> Rt[postRoutes]
    Rt --> C[postController]
    C --> V[validatePost<br/>Post.js]
    V --> D[(posts.json)]
    D -->|tableau d'objets| C
    C -->|JSON| R
    R -->|setState| UI[Nouveau rendu]
```

**Les 5 couches et leur rôle :**

| Couche | Fichiers clés | Responsabilité | Ne fait PAS |
|---|---|---|---|
| Présentation | `components/` | Afficher, capturer les clics | Lire le fichier de données |
| État | `context/PostContext.jsx` | Mémoriser les articles, loading, erreurs | Parler HTTP directement (délégué à `api/`) |
| Client HTTP | `api/posts.js` | Construire les requêtes `fetch` | Mettre à jour l'UI |
| API | `app.js`, `routes/`, `controllers/` | Valider, lire/écrire le fichier | Générer du HTML |
| Données | `models/Post.js`, `data/posts.json` | Valider la structure et stocker | Connaître React |

## 2. Séquence d'une requête (liste avec recherche)

```mermaid
sequenceDiagram
    participant H as PostList.jsx
    participant C as PostContext
    participant A as api/posts.js
    participant E as Express
    participant Ctrl as getPosts
    participant DB as posts.json

    H->>H: saisie dans SearchBar (debounce 250ms)
    H->>C: loadPosts(filters)
    C->>C: setLoading(true)
    C->>A: fetchPosts(params)
    A->>E: GET /api/posts?search=react&sort=popular
    E->>E: cors + express.json + routage
    E->>Ctrl: asyncHandler(getPosts)
    Ctrl->>DB: readPosts() puis filter() + sort()
    DB-->>Ctrl: tableau d'articles
    Ctrl-->>E: res.json(posts)
    E-->>A: réponse JSON
    A-->>C: tableau
    C->>C: setPosts(...) + setLoading(false)
    C-->>H: nouveau rendu
    H->>H: posts.map(PostCard)
```

## 3. Séquence d'ouverture d'un article (compteur de vues)

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant D as PostDetail.jsx
    participant A as api/posts.js
    participant Ctrl as getPostById
    participant DB as posts.json

    U->>D: clic sur « Lire l'article »
    D->>A: fetchPost(id) avec countView = true
    A->>Ctrl: GET /api/posts/:id
    Ctrl->>DB: readPosts() + findIndex()
    Ctrl->>Ctrl: views + 1 et updatedAt
    Ctrl->>DB: writePosts(posts)
    Ctrl-->>A: article avec le nouveau total
    A-->>D: setPost(data)
    D-->>U: affichage des paragraphes et des vues
```

> Le formulaire d'édition appelle `fetchPost(id, { countView: false })`, ce qui ajoute `?view=0` : modifier un article ne gonfle pas son compteur.

## 4. Modèle de données

```mermaid
erDiagram
    POST {
        String _id PK "24 caractères hex"
        String title "required, trim, max 120"
        String author "required, trim"
        String content "required, trim, min 20"
        Array tags "tableau de chaînes, défaut []"
        String category "enum CATEGORIES, défaut Autre"
        Number views "serveur uniquement, défaut 0"
        String createdAt "ISO, ajouté à la création"
        String updatedAt "ISO, modifié à chaque PUT et chaque vue"
    }
```

Stockage : un simple tableau JSON dans **`backend/data/posts.json`**. Le fichier est créé au premier lancement avec 6 articles de démo en français, puis conservé entre les redémarrages.

## 5. Arbre des fichiers

```text
05-Blog-Platform/
├── README.md
├── start.ps1                      ← lance les deux serveurs
├── status.ps1                     ← diagnostic des paquets/ports
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── data/posts.json            ← les 6 articles (créé au 1er lancement)
│   ├── server.js                  ← point d'entrée
│   └── src/
│       ├── app.js                 ← configuration Express
│       ├── config/db.js           ← lecture/écriture du fichier JSON
│       ├── models/Post.js         ← validations
│       ├── controllers/postController.js  ← 5 actions CRUD + vues
│       ├── routes/postRoutes.js   ← 5 routes
│       ├── middleware/
│       │   ├── asyncHandler.js    ← capture les erreurs async
│       │   └── errorMiddleware.js ← 404 + erreurs JSON
│       └── utils/seed.js          ← 6 articles de démo
├── frontend/
│   ├── package.json
│   ├── index.html                 ← div#root
│   ├── vite.config.js             ← port 5174
│   ├── .env.example
│   └── src/
│       ├── main.jsx               ← montage React
│       ├── App.jsx                ← routes + page 404
│       ├── styles.css
│       ├── api/posts.js           ← fetch
│       ├── context/PostContext.jsx ← état global
│       └── components/
│           ├── Navbar.jsx
│           ├── PostList.jsx
│           ├── PostCard.jsx
│           ├── PostDetail.jsx
│           ├── PostForm.jsx
│           ├── SearchBar.jsx
│           └── CategoryFilter.jsx
└── docs/
    ├── GUIDE.md
    ├── FICHES.md
    ├── RECONSTRUCTION.md
    ├── EXAMEN.md
    ├── CORRIGE.md
    └── ORAL.md
```

## 6. Les 5 routes de l'API (à apprendre par cœur)

| Verbe | URL | Action | Code succès | Code d'erreur typique |
|---|---|---|---|---|
| GET | `/api/posts` | Lister + search + tag + category + sort | 200 | 500 |
| GET | `/api/posts/:id` | Lire un article et +1 vue (`?view=0` désactive) | 200 | 400 (id invalide), 404 |
| POST | `/api/posts` | Créer | 201 | 400 (validation) |
| PUT | `/api/posts/:id` | Modifier | 200 | 400, 404 |
| DELETE | `/api/posts/:id` | Supprimer | 200 | 400, 404 |

Codes HTTP utiles :

| Code | Nom | Quand ? |
|---|---|---|
| 200 | OK | Lecture ou modification réussie |
| 201 | Created | Ressource créée (POST) |
| 204 | No Content | Succès sans corps (géré par le client, pas renvoyé ici) |
| 400 | Bad Request | Entrée invalide (id, validation) |
| 404 | Not Found | Route ou ressource introuvable |
| 409 | Conflict | Doublon / violation d'unicité (non utilisé ici) |
| 500 | Internal Server Error | Erreur non prévue |

## 7. Les hooks React vus dans ce projet

| Hook | Rôle | Exemple ici |
|---|---|---|
| `useState` | Stocker une valeur locale | `posts`, `loading`, `filters`, `form` |
| `useEffect` | Effet après rendu | charger les articles quand `filters` change ; pré-remplir le formulaire |
| `useCallback` | Mémoïser une fonction | `loadPosts` (évite boucle dans `useEffect`) |
| `useMemo` | Mémoïser une valeur calculée | l'objet `value` du contexte |
| `useContext` | Lire un contexte | `usePosts()` |
| `useParams` | Lire les paramètres d'URL | `:id` |
| `useNavigate` | Rediriger en code | retour à la liste après sauvegarde |

Règle : `useEffect` avec tableau de dépendances `[a, b]` se relance quand `a` ou `b` change.

## 8. Quatre patterns à retenir

### a) Mise à jour immuable de l'état
```js
// ✅ correct
setPosts(prev => prev.map(p => p._id === id ? updated : p));
// ❌ faux
posts.find(p => p._id === id).title = updated.title; // mutation directe
```

### b) Gestion centralisée des erreurs (backend)
```js
// contrôleur : pas de try/catch
export async function getPosts(req, res) { ... }
// route : on enveloppe
router.get('/', asyncHandler(getPosts));
// middleware final : une seule réponse d'erreur
app.use(errorHandler);
```

### c) Composant contrôlé (frontend)
```jsx
<input value={form.title} onChange={handleChange} name="title" />
// La valeur vient de l'état, l'état est mis à jour par l'événement.
```

### d) Champ dérivé : chaîne d'UI ↔ tableau d'API
```js
// affichage : tableau -> chaîne
post.tags.join(', ')
// envoi : chaîne -> tableau
form.tags.split(',').map(tag => tag.trim()).filter(Boolean)
```

## 9. Pièges classiques (et leur symptôme)

| Erreur | Symptôme | Correction |
|---|---|---|
| `dotenv.config()` après `app.listen()` | `PORT` toujours à 5002 | Appeler `config()` en premier |
| Middlewares d'erreur avant les routes | Toutes les requêtes → 404 | Les mettre en fin de `app.js` |
| Ordre des spreads inversé `{ ...clean, ...ancien }` | La réponse contient l'ancienne version | Mettre `...clean` **après** `...posts[index]` |
| `validatePost` oublié dans `updatePost` | Contenu de 3 caractères accepté en UPDATE | Appeler `validatePost(req.body, { partial: true })` |
| `writeBooks` oublié après incrément | Les vues reviennent à leur ancienne valeur au redémarrage | `await writePosts(posts)` |
| `views` accepté par le formulaire | Un utilisateur peut tricher sur le tri « popular » | Ne jamais mettre `views` dans `clean` |
| `useEffect` sans tableau ni nettoyage | Requêtes en boucle | `[filters, loadPosts]` + `clearTimeout` |
| `useCallback` oublié sur `loadPosts` | Boucle de rechargement | Mémoïser la fonction |
| `Field` défini dans `PostForm` | L'input perd le focus à chaque frappe | Déclarer `Field` hors du composant |
| `JSON.stringify` oublié | Backend reçoit `[object Object]` | Convertir le corps |
| `Content-Type` absent | `req.body` = `undefined` | Header + `express.json()` |
| CORS oublié | Erreur dans la console du navigateur | `app.use(cors(...))` |
| `key` manquant dans `.map()` | Warning React, UI qui clignote | `key={post._id}` |

## 10. Méthode pour réécrire sans regarder

1. **Dessine** l'architecture sur papier (les 5 couches + le sens des flèches).
2. **Écris le modèle** `Post.js` en premier : c'est le contrat du projet.
3. **Écris les 5 contrôleurs** dans cet ordre : `getPosts`, `getPostById`, `createPost`, `updatePost`, `deletePost`.
4. **Écris les routes** : 5 lignes, aucune logique dedans.
5. **Écris `app.js`** en respectant l'ordre : cors → json → health → posts → 404 → erreurs.
6. **Écris `server.js`** : config → `await connectDB()` → `listen`.
7. **Côté frontend** : `main.jsx` → `App.jsx` → `api/posts.js` → `PostContext.jsx` → composants → CSS.
8. **Vérifie** avec l'examen (`docs/EXAMEN.md`) sans consulter `CORRIGE.md`.

> Astuce : si tu bloques sur une ligne, relis **l'explication** dans `GUIDE.md`, pas le code. Puis recopie de mémoire.

## 11. Vocabulaire à placer dans une explication orale

- **Persistance** : capacité à conserver les données entre deux exécutions (ici, le fichier JSON).
- **CRUD** : Create, Read, Update, Delete.
- **Middleware** : fonction qui s'exécute entre la requête et la réponse.
- **Routeur** : objet qui associe méthode HTTP + chemin à un contrôleur.
- **Debounce** : retarder l'exécution jusqu'à ce que l'activité s'arrête.
- **État contrôlé** : valeur d'un champ détenue par React, pas par le DOM.
- **Immuabilité** : remplacer l'état plutôt que le modifier sur place.
- **CORS** : mécanisme de sécurité du navigateur entre deux origines différentes.
- **Import dynamique** : `await import(...)` chargé seulement au besoin.
- **Charge utile (payload)** : les données envoyées dans le corps d'une requête ou d'une réponse.
