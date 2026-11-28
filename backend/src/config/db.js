// Accès à la "base de données".
// Ici la base est simplement un fichier JSON : backend/data/posts.json.
// Aucun serveur à installer, aucun binaire à télécharger : Node sait lire/écrire des fichiers.

import fs from 'node:fs/promises'; // version Promise de l'API fichiers de Node
import path from 'node:path'; // pour construire un chemin propre
import { fileURLToPath } from 'node:url'; // pour transformer l'URL du module en chemin disque

// Dans un module ES, __dirname n'existe pas. On le reconstruit à partir de import.meta.url.
// Depuis src/config/ : remonter de deux dossiers donne la racine de backend/.
const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DATA_FILE = path.resolve(currentDir, '../../data/posts.json');

export async function connectDB() {
  // recursive: true crée le dossier data/ s'il n'existe pas encore (comme mkdir -p).
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    await fs.access(DATA_FILE); // access() réussit si le fichier existe, sinon il jette une erreur.
  } catch {
    // Première exécution : on crée un tableau vide. Le seed ajoutera les articles de démo.
    await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
  }

  // Import dynamique : on ne charge seed.js qu'ici, au moment voulu.
  // Cela évite un cycle d'imports (db.js -> seed.js -> db.js).
  const { seedPosts } = await import('../utils/seed.js');
  await seedPosts();

  console.log('✅ Stockage JSON prêt :', DATA_FILE);
}

export async function readPosts() {
  const raw = await fs.readFile(DATA_FILE, 'utf8'); // lit le fichier en texte
  return JSON.parse(raw); // transforme le texte en tableau d'objets JavaScript
}

export async function writePosts(posts) {
  // null = pas de remplacement de valeurs ; 2 = indentation de 2 espaces (fichier lisible).
  const text = JSON.stringify(posts, null, 2) + '\n';
  await fs.writeFile(DATA_FILE, text, 'utf8'); // écrase tout le fichier avec la nouvelle version
}

export async function disconnectDB() {
  // Rien à fermer : contrairement à MongoDB, un fichier n'a pas de connexion à libérer.
}
