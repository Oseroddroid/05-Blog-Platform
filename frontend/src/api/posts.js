// Client HTTP : TOUTE communication avec le backend passe par ce fichier.
// Ainsi, si l'API change, on ne modifie qu'un seul endroit.

// import.meta.env lit les variables VITE_* définies dans .env.local
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

// Fonction centrale : elle évite de répéter fetch / gestion d'erreur partout.
async function request(path = '/posts', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options, // méthode, body...
    headers: {
      'Content-Type': 'application/json', // on envoie du JSON
      ...(options.headers || {}),
    },
  });

  // Les réponses 204 n'ont pas de corps : on ne tente pas de les parser.
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    // Le backend renvoie { success, status, message } -> on remonte le message.
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}

// GET /api/posts?search=...&tag=...&category=...&sort=...
export function fetchPosts(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value) // on retire les valeurs vides
  ).toString();

  return request(query ? `/posts?${query}` : '/posts');
}

// GET /api/posts/:id — countView=false sert au formulaire d'édition.
export function fetchPost(id, { countView = true } = {}) {
  return request(`/posts/${id}${countView ? '' : '?view=0'}`);
}

// POST /api/posts
export function createPost(post) {
  return request('/posts', { method: 'POST', body: JSON.stringify(post) });
}

// PUT /api/posts/:id
export function updatePost(id, post) {
  return request(`/posts/${id}`, { method: 'PUT', body: JSON.stringify(post) });
}

// DELETE /api/posts/:id
export function deletePost(id) {
  return request(`/posts/${id}`, { method: 'DELETE' });
}
