// Routeur principal : associe une URL à un composant.
// Les routes sont définies ici, pas dans main.jsx.

import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import PostList from './components/PostList.jsx';
import PostDetail from './components/PostDetail.jsx';
import PostForm from './components/PostForm.jsx';

// Petite page 404 déclarée ici pour éviter un fichier supplémentaire.
function NotFound() {
  return (
    <div className="not-found">
      <h1>404</h1>
      <p>Cette page n’existe pas.</p>
      <Link to="/" className="btn">Retour aux articles</Link>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <Routes>
          {/* index = page affichée exactement sur "/" */}
          <Route path="/" element={<PostList />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          <Route path="/new" element={<PostForm mode="create" />} />
          <Route path="/edit/:id" element={<PostForm mode="edit" />} />
          {/* * = toute URL non reconnue */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">Projet 05 — Plateforme de blog · Fait maison ✍️</footer>
    </div>
  );
}
