// Formulaire réutilisable pour l'ajout ET la modification d'un article.
// On change seulement la prop mode : 'create' ou 'edit'.

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchPost } from '../api/posts';
import { usePosts } from '../context/PostContext.jsx';

// Même liste que dans le modèle backend : c'est volontaire, on verra en fiche
// comment éviter cette duplication avec une source partagée.
const CATEGORIES = ['Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre'];

const EMPTY_FORM = {
  title: '',
  author: '',
  category: 'Technologie',
  tags: '', // chaîne saisie par l'utilisateur, convertie en tableau avant l'envoi
  content: '',
};

// Field est défini HORS du composant principal.
// Si on le définissait à l'intérieur, React le recréerait à chaque frappe et
// l'input serait démonté/remonté -> perte du focus au clavier.
function Field({ name, label, type = 'text', placeholder = '', value, error, onChange, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || (
        <input
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
        />
      )}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function PostForm({ mode }) {
  const { id } = useParams(); // undefined en mode création
  const navigate = useNavigate(); // permet de rediriger après enregistrement
  const { addPost, editPost } = usePosts();

  const [form, setForm] = useState(() => ({ ...EMPTY_FORM }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState('');

  // En édition, on recharge l'article avec ?view=0 pour ne pas compter cette lecture.
  useEffect(() => {
    if (mode !== 'edit') return; // rien à charger en mode création

    fetchPost(id, { countView: false })
      .then((post) => {
        setForm({
          title: post.title,
          author: post.author,
          category: post.category,
          tags: post.tags.join(', '), // tableau -> chaîne pour l'input
          content: post.content,
        });
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [mode, id]);

  // Gestion générique des champs : l'attribut name de l'input donne la clé à modifier.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Validation côté client : elle évite un aller-retour inutile vers l'API.
  function validate() {
    const next = {};

    if (!form.title.trim()) next.title = 'Le titre est obligatoire';
    else if (form.title.trim().length > 120) {
      next.title = 'Le titre ne peut pas dépasser 120 caractères';
    }

    if (!form.author.trim()) next.author = 'L’auteur est obligatoire';

    if (!form.content.trim()) next.content = 'Le contenu est obligatoire';
    else if (form.content.trim().length < 20) {
      next.content = 'Le contenu doit contenir au moins 20 caractères';
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault(); // empêche le rechargement de la page par le navigateur

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return; // on s'arrête s'il y a des erreurs

    setBusy(true);
    try {
      const values = {
        title: form.title.trim(),
        author: form.author.trim(),
        category: form.category,
        // 'react, node , js' -> ['react', 'node', 'js']
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        content: form.content.trim(),
      };

      if (mode === 'create') await addPost(values);
      else await editPost(id, values);

      navigate('/'); // retour à la liste une fois l'API OK
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="empty-state">Chargement de l’article…</p>;
  if (loadError) return <p className="alert alert-error">{loadError}</p>;

  return (
    <div className="form-page">
      <h1>{mode === 'create' ? 'Écrire un article' : 'Modifier l’article'}</h1>
      <p className="form-subtitle">
        {mode === 'create'
          ? 'Remplissez les champs puis publiez votre article.'
          : 'Les champs sont pré-remplis avec les valeurs actuelles.'}
      </p>

      <form className="post-form" onSubmit={handleSubmit} noValidate>
        <Field
          name="title"
          label="Titre *"
          placeholder="Ex. Comprendre React en 10 minutes"
          value={form.title}
          error={errors.title}
          onChange={handleChange}
        />
        <Field
          name="author"
          label="Auteur *"
          placeholder="Ex. Claire Martin"
          value={form.author}
          error={errors.author}
          onChange={handleChange}
        />

        <Field name="category" label="Catégorie" value={form.category} error={errors.category}>
          <select name="category" value={form.category} onChange={handleChange}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field
          name="tags"
          label="Tags (séparés par des virgules)"
          placeholder="react, javascript, débutant"
          value={form.tags}
          error={errors.tags}
          onChange={handleChange}
        />

        <Field name="content" label="Contenu *" value={form.content} error={errors.content}>
          <textarea
            name="content"
            rows="10"
            value={form.content}
            placeholder="Écrivez votre article ici…"
            onChange={handleChange}
          />
        </Field>

        {errors.submit && <p className="alert alert-error">{errors.submit}</p>}

        <button type="submit" className="btn" disabled={busy}>
          {busy
            ? 'Enregistrement…'
            : mode === 'create'
              ? 'Publier l’article'
              : 'Enregistrer les modifications'}
        </button>
      </form>
    </div>
  );
}
