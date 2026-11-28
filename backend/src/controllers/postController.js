// Contrôleurs = logique métier de l'API.
// Chaque fonction reçoit (req, res) et renvoie une réponse JSON.
// Les erreurs ne sont pas attrapées ici : c'est asyncHandler qui les transmet au middleware.

import { randomBytes } from 'node:crypto'; // génère des octets aléatoires (pour les identifiants)
import { readPosts, writePosts } from '../config/db.js';
import { validatePost } from '../models/Post.js';

// On garde le format d'un identifiant MongoDB (24 caractères hexadécimaux)
// pour que le frontend, qui utilise post._id, n'ait rien à changer.
const ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const newId = () => randomBytes(12).toString('hex'); // 12 octets = 24 caractères hex

// GET /api/posts -> liste (avec recherche, filtres tag/catégorie et tri)
export async function getPosts(req, res) {
  // req.query contient les paramètres après "?" : ?search=react&tag=js&sort=popular
  const { search = '', tag = '', category = '', sort = 'recent' } = req.query;
  let posts = await readPosts();

  // Recherche insensible à la casse sur le titre OU le contenu.
  if (search.trim()) {
    const needle = search.trim().toLocaleLowerCase();
    posts = posts.filter(
      (post) =>
        post.title.toLocaleLowerCase().includes(needle) ||
        post.content.toLocaleLowerCase().includes(needle)
    );
  }

  // Filtre exact sur un tag présent dans le tableau post.tags.
  if (tag) {
    posts = posts.filter((post) => post.tags.includes(tag));
  }

  // Filtre exact sur la catégorie.
  if (category) {
    posts = posts.filter((post) => post.category === category);
  }

  // On transforme un mot lisible en fonction de comparaison pour Array.sort().
  // sort() attend un nombre négatif (a avant b), positif (b avant a) ou 0.
  const sorters = {
    recent: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    popular: (a, b) => b.views - a.views,
    titre: (a, b) => a.title.localeCompare(b.title, 'fr'),
  };
  posts.sort(sorters[sort] || sorters.recent); // valeur par défaut sécurisée

  res.status(200).json(posts);
}

// GET /api/posts/:id -> un article, et on incrémente son nombre de vues.
export async function getPostById(req, res) {
  const { id } = req.params; // paramètre dynamique de l'URL

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const posts = await readPosts();
  const index = posts.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Article introuvable' });

  // Le formulaire d'édition passe ?view=0 pour ne pas compter ses propres lectures.
  const countView = req.query.view !== '0';
  if (countView) {
    posts[index].views = (posts[index].views || 0) + 1;
    posts[index].updatedAt = new Date().toISOString();
    await writePosts(posts);
  }

  res.status(200).json(posts[index]);
}

// POST /api/posts -> création (req.body vient de express.json())
export async function createPost(req, res) {
  const clean = validatePost(req.body); // lève une ValidationError si une règle n'est pas respectée
  const now = new Date().toISOString();

  const post = {
    _id: newId(),
    ...clean, // étale les champs validés (title, author, content, tags, category)
    views: 0, // compteur privé : le client ne peut pas l'imposer
    createdAt: now,
    updatedAt: now,
  };

  const posts = await readPosts();
  posts.push(post); // on ajoute à la fin du tableau
  await writePosts(posts); // on réécrit tout le fichier

  res.status(201).json(post); // 201 = Created
}

// PUT /api/posts/:id -> mise à jour partielle
export async function updatePost(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const posts = await readPosts();
  const index = posts.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Article introuvable' });

  const clean = validatePost(req.body, { partial: true });
  // L'ordre de l'étalement est important : clean écrase les anciennes valeurs,
  // mais _id, views et createdAt restent intacts puisqu'ils ne sont pas dans clean.
  const updated = {
    ...posts[index],
    ...clean,
    updatedAt: new Date().toISOString(),
  };

  posts[index] = updated;
  await writePosts(posts);

  res.status(200).json(updated);
}

// DELETE /api/posts/:id -> suppression
export async function deletePost(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const posts = await readPosts();
  const index = posts.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Article introuvable' });

  posts.splice(index, 1); // retire 1 élément à la position index
  await writePosts(posts);

  res.status(200).json({ success: true, id });
}
