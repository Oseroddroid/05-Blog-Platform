// Point d'entrée UNIQUE du backend.
// Rôle de ce fichier : lire la config, ouvrir la base, puis allumer le serveur.
// Toute la logique HTTP est déléguée à src/app.js (séparation des responsabilités).

import dotenv from 'dotenv'; // librairie qui lit le fichier .env et remplit process.env
import app from './src/app.js'; // l'application Express (routes + middlewares)
import { connectDB } from './src/config/db.js'; // fonction d'ouverture du stockage JSON

// On charge le .env AVANT de lire process.env.PORT.
dotenv.config();

const PORT = process.env.PORT || 5002; // « || » = valeur par défaut si la variable est vide

// await = on attend que la base soit prête avant d'accepter des requêtes.
await connectDB();

// listen() démarre le serveur HTTP sur le port choisi.
app.listen(PORT, () => {
  console.log(`🚀 API blog démarrée : http://localhost:${PORT}`);
  console.log(`   Health check : http://localhost:${PORT}/api/health`);
});
