// État global des articles : évite de propager des props dans tous les composants.
// Pour un projet de ce niveau, le Context API suffit largement (pas besoin de Redux).

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as api from '../api/posts';

// createContext(null) : valeur par défaut null -> permet de détecter un mauvais usage.
const PostContext = createContext(null);

export function PostProvider({ children }) {
  const [posts, setPosts] = useState([]); // tableau d'articles affichés
  const [loading, setLoading] = useState(true); // état de chargement
  const [error, setError] = useState(''); // message d'erreur éventuel

  // useCallback mémoïse la fonction : sa référence ne change pas à chaque render.
  const loadPosts = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      setPosts(await api.fetchPosts(params));
    } catch (err) {
      setError(err.message);
    } finally {
      // finally s'exécute dans TOUS les cas (succès ou erreur).
      setLoading(false);
    }
  }, []);

  // Après création, on ajoute l'article renvoyé par l'API directement dans l'état.
  // Intérêt : pas besoin de recharger toute la liste.
  const addPost = useCallback(async (data) => {
    const created = await api.createPost(data);
    setPosts((prev) => [created, ...prev]);
    return created;
  }, []);

  // map() remplace uniquement l'article modifié (immuabilité = on ne mute pas l'état).
  const editPost = useCallback(async (id, data) => {
    const updated = await api.updatePost(id, data);
    setPosts((prev) => prev.map((post) => (post._id === id ? updated : post)));
    return updated;
  }, []);

  // filter() retire l'article supprimé.
  const removePost = useCallback(async (id) => {
    await api.deletePost(id);
    setPosts((prev) => prev.filter((post) => post._id !== id));
  }, []);

  // useMemo évite de recréer l'objet de valeur à chaque rendu du provider.
  const value = useMemo(
    () => ({ posts, loading, error, loadPosts, addPost, editPost, removePost }),
    [posts, loading, error, loadPosts, addPost, editPost, removePost]
  );

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}

// Hook personnalisé : raccourci pour consommer le contexte.
export function usePosts() {
  const ctx = useContext(PostContext);
  if (!ctx) throw new Error('usePosts doit être utilisé à l’intérieur de <PostProvider>');
  return ctx;
}
