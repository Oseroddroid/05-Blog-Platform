// Page d'accueil : recherche, filtres, tri, grille d'articles et suppression.

import { useEffect, useState } from 'react';
import SearchBar from './SearchBar.jsx';
import CategoryFilter from './CategoryFilter.jsx';
import PostCard from './PostCard.jsx';
import { usePosts } from '../context/PostContext.jsx';

export default function PostList() {
  const { posts, loading, error, loadPosts, removePost } = usePosts();

  const [filters, setFilters] = useState({
    search: '',
    tag: '',
    category: '',
    sort: 'recent',
  });

  // useEffect = effet de bord après rendu. Il se relance quand filters change.
  useEffect(() => {
    // Debounce : on attend 250 ms après la dernière frappe avant d'appeler l'API.
    // Évite d'envoyer une requête à chaque caractère saisi.
    const timer = setTimeout(() => loadPosts(filters), 250);

    // La fonction de nettoyage annule le timer si l'effet est relancé entre-temps.
    return () => clearTimeout(timer);
  }, [filters, loadPosts]);

  // Update immuable d'un seul champ de l'objet filters.
  function handleFilterChange(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  async function handleDelete(id) {
    // window.confirm renvoie true ou false selon le clic de l'utilisateur.
    if (!window.confirm('Supprimer cet article définitivement ?')) return;
    try {
      await removePost(id);
    } catch (err) {
      window.alert(`Suppression impossible : ${err.message}`);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tous les articles</h1>
          <p>{posts.length} article{posts.length > 1 ? 's' : ''} disponible{posts.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      <SearchBar {...filters} onChange={handleFilterChange} />
      <CategoryFilter category={filters.category} onChange={handleFilterChange} />

      {error && <p className="alert alert-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Chargement des articles…</p>
      ) : posts.length === 0 ? (
        <p className="empty-state">Aucun article ne correspond à votre recherche.</p>
      ) : (
        <div className="post-grid">
          {/* key aide React à identifier chaque carte lors des mises à jour. */}
          {posts.map((post) => (
            <PostCard key={post._id} post={post} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </>
  );
}
