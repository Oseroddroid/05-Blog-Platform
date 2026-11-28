// Carte affichant un article dans la grille de la page d'accueil.

import { Link } from 'react-router-dom';

export default function PostCard({ post, onDelete }) {
  // On coupe l'extrait à 160 caractères pour garder des cartes de hauteur proche.
  const excerpt = post.content.length > 160 ? `${post.content.slice(0, 160)}…` : post.content;
  const date = new Date(post.createdAt).toLocaleDateString('fr-FR');

  return (
    <article className="post-card">
      <div className="post-card-body">
        <span className="badge">{post.category}</span>
        <h3>{post.title}</h3>
        <p className="author">par {post.author}</p>
        <p className="excerpt">{excerpt}</p>

        <div className="tag-list">
          {post.tags.map((tag) => (
            <span className="tag" key={tag}>#{tag}</span>
          ))}
        </div>

        <p className="meta">{date} · {post.views} vue{post.views > 1 ? 's' : ''}</p>

        <div className="card-actions">
          <Link to={`/posts/${post._id}`} className="btn btn-outline btn-small">
            Lire l’article
          </Link>
          <Link to={`/edit/${post._id}`} className="btn btn-ghost btn-small">
            Modifier
          </Link>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={() => onDelete(post._id)}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
