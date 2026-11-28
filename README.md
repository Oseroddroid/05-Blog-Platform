# Projet 05 — Blog Platform (React + Express + JSON)

Plateforme de blog de type Medium construite **de zéro** : articles, recherche dans le titre et le contenu, filtres par tag et catégorie, tris, compteur de vues, création, modification et suppression d'articles.

## Démarrage

⚠️ **Il faut garder DEUX terminaux ouverts en même temps.** Si tu fermes un terminal, le serveur s'arrête et le navigateur affiche `ERR_CONNECTION_REFUSED`.

Les ports choisis sont **5002** pour l'API et **5174** pour Vite (le projet 01 utilise déjà 5001 et 5173).

**Astuce réseau** : le registre npm par défaut est très lent ici. Utilise le miroir (une seule fois) :
```powershell
npm config set registry https://registry.npmmirror.com
```

### Terminal 1 — Backend
```powershell
cd backend
npm install
npm run dev
```
→ API sur `http://localhost:5002` (laisser ce terminal ouvert)

> Aucun MongoDB à installer : les articles sont stockés dans **`backend/data/posts.json`**. Ce fichier est créé automatiquement au premier lancement avec 6 articles de démo en français, et **les modifications sont conservées** au redémarrage.
> Pour vider la base : supprime `backend/data/posts.json`, puis relance le backend.

### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev
```
→ Interface sur `http://localhost:5174` (laisser ce terminal ouvert)

Ouvre ensuite **http://localhost:5174** dans le navigateur.

## Scripts pratiques (Windows)

```powershell
.\status.ps1   # état des dépendances, des ports et des processus
.\start.ps1    # lance les deux serveurs dans deux fenêtres séparées
```

## Vérification rapide

```powershell
Invoke-RestMethod http://localhost:5002/api/health
Invoke-RestMethod http://localhost:5002/api/posts
Invoke-RestMethod "http://localhost:5002/api/posts?search=react&sort=popular"
Invoke-RestMethod "http://localhost:5002/api/posts?tag=react&category=Technologie"
```

## Structure des docs

| Fichier | Contenu |
|---|---|
| `docs/GUIDE.md` | Explication **ligne par ligne** de tous les fichiers |
| `docs/FICHES.md` | Schémas Mermaid, tables, vocabulaire, méthode de réécriture |
| `docs/RECONSTRUCTION.md` | Exercices à trous à recopier de mémoire |
| `docs/EXAMEN.md` | Examen de fin de projet (à faire **sans** regarder le code), noté /40 |
| `docs/CORRIGE.md` | Corrigé — à n'ouvrir **qu'après** l'examen |
| `docs/ORAL.md` | Script d'explication orale de 5 à 7 minutes |

## Parcours recommandé

1. Lire `docs/FICHES.md` (10 min).
2. Lire `docs/GUIDE.md` en suivant l'ordre des fichiers.
3. Lancer l'app et jouer avec l'interface (ouvrir un article pour voir les vues augmenter).
4. Recopier les fichiers dans `reconstruction/` sans regarder.
5. Passer `docs/EXAMEN.md`, puis comparer avec `docs/CORRIGE.md`.
6. Passer au projet suivant.
