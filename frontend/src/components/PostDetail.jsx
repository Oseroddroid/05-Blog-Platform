// Page détaillée d'un article. Ici on appelle l'API directement (pas le contexte)
// pour montrer les deux approches possibles.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchPost } from '../api/posts';

export default function PostDetail() {
  const { id } = useParams(); // lit le :id de la route /posts/:id
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false; // évite de modifier l'état si on quitte la page avant la fin

    setLoading(true);
    // Un appel à cette page compte une vue : c'est le comportement par défaut.
    fetchPost(id)
      .then((data) => {
        if (!cancelled) setPost(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]); // si l'id change, on recharge

  if (loading) return <p className="empty-state">Chargement…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!post) return <p className="empty-state">Article introuvable.</p>;

  const date = new Date(post.createdAt).toLocaleDateString('fr-FR');

  return (
    <article className="detail">
      <Link to="/" className="back-link">← Retour aux articles</Link>

      <div className="detail-header">
        <span className="badge">{post.category}</span>
        <h1>{post.title}</h1>
        <p className="detail-author">par {post.author}</p>
        <p className="detail-meta">{date} · {post.views} vue{post.views > 1 ? 's' : ''}</p>

        <div className="tag-list">
          {post.tags.map((tag) => (
            <span className="tag" key={tag}>#{tag}</span>
          ))}
        </div>
      </div>

      <div className="detail-content">
        {/* Les paragraphes sont séparés par deux retours à la ligne dans le JSON. */}
        {post.content.split('\n\n').filter(Boolean).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <Link to={`/edit/${post._id}`} className="btn">Modifier cet article</Link>
    </article>
  );
}
