// Données de démonstration.
// seedPosts() est appelée au démarrage (voir config/db.js) et par "npm run seed".

import { randomBytes } from 'node:crypto';
import { readPosts, writePosts } from '../config/db.js';

const DEMO_POSTS = [
  {
    title: 'Comprendre React en 10 minutes',
    author: 'Claire Martin',
    content:
      'React repose sur une idée simple : décrire l’interface comme une fonction de l’état. Quand l’état change, React recalcule le rendu et met à jour seulement ce qui a changé dans le navigateur.\n\nCommence par trois notions : les composants, les props et le state. Un composant est une fonction qui retourne du JSX, les props sont ses entrées, et le state est sa mémoire locale.',
    tags: ['react', 'javascript', 'débutant'],
    category: 'Technologie',
    views: 142,
  },
  {
    title: 'Écrire du CSS maintenable',
    author: 'Nicolas Bernard',
    content:
      'Un stylesheet qui grandit devient vite illisible. La première étape est de définir des variables de couleurs et d’espacements dans :root, puis de les réutiliser partout au lieu de répéter les mêmes valeurs.\n\nEnsuite, donne à chaque bloc un rôle clair : structure, composants, états, responsive. Cette organisation permet de retrouver une règle en quelques secondes.',
    tags: ['css', 'design', 'bonnes-pratiques'],
    category: 'Design',
    views: 87,
  },
  {
    title: 'Une routine de lecture qui change tout',
    author: 'Sophie Durand',
    content:
      'Lire régulièrement ne dépend pas de la motivation, mais d’un rituel suffisamment petit pour être répété. Dix minutes chaque matin suffisent pour créer une habitude durable.\n\nNote ensuite une idée par chapitre dans un carnet. Ce geste simple transforme une lecture passive en connaissance réellement mémorisée.',
    tags: ['lecture', 'habitudes', 'productivité'],
    category: 'Productivité',
    views: 64,
  },
  {
    title: 'Trois jours à Lisbonne',
    author: 'Julien Petit',
    content:
      'Lisbonne se découvre à pied. Le matin, commence par le quartier de l’Alfama, ses ruelles étroites et ses points de vue sur le fleuve. Prends le tram 28 pour le plaisir, mais marche dès que tu peux.\n\nLe soir, installe-toi près du fleuve pour un dîner simple. La ville a ce rare talent de paraître grande et intime à la fois.',
    tags: ['voyage', 'portugal', 'week-end'],
    category: 'Voyage',
    views: 210,
  },
  {
    title: 'Le pain maison sans pétrissage',
    author: 'Marie Leroy',
    content:
      'Il faut seulement de la farine, de l’eau, du sel et une pincée de levure. On mélange, on couvre, et on laisse reposer plusieurs heures : le temps fait le travail du pétrissage.\n\nLe four très chaud crée une croûte dorée et une mie aérée. Même une première tentative donne un pain tout à fait présentable.',
    tags: ['cuisine', 'pain', 'recette'],
    category: 'Cuisine',
    views: 156,
  },
  {
    title: 'Pourquoi choisir un fichier JSON',
    author: 'Thomas Robert',
    content:
      'Pour un petit projet, un fichier JSON remplace avantageusement une base de données. Node sait le lire et l’écrire nativement, sans installation supplémentaire.\n\nLes données survivent au redémarrage du serveur et restent lisibles par un être humain. Quand le projet grandira, il sera temps de migrer vers une vraie base.',
    tags: ['node', 'express', 'json'],
    category: 'Technologie',
    views: 39,
  },
];

export async function seedPosts() {
  let posts = [];

  // Si le fichier n'existe pas encore, on part d'un tableau vide.
  try {
    posts = await readPosts();
  } catch {
    posts = [];
  }

  // On ne remplit que si la base est vide : on ne remplace pas les données de l'utilisateur.
  if (posts.length > 0) return;

  const now = Date.now();
  const seeded = DEMO_POSTS.map((post, index) => ({
    _id: randomBytes(12).toString('hex'), // identifiant au format MongoDB (24 hex)
    ...post,
    // décalage de 1 seconde pour que le tri "recent" garde l'ordre de la liste
    createdAt: new Date(now - index * 1000).toISOString(),
    updatedAt: new Date(now - index * 1000).toISOString(),
  }));

  await writePosts(seeded);
  console.log(`🌱 ${DEMO_POSTS.length} articles de démonstration insérés`);
}
