// "Modèle" de données : la forme d'un article et les règles de validation.
// Avant c'était un schéma Mongoose ; maintenant c'est une simple fonction JavaScript.
// Le contrôleur l'appelle avant toute création ou modification.

// Liste fermée de catégories : évite n'importe quelle valeur dans la base.
export const CATEGORIES = ['Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre'];

// Fabrique une erreur avec le même format que celle qu'attend errorMiddleware.js.
// err.errors est un objet du type { title: { message: '...' }, ... }.
function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError'; // errorMiddleware reconnaît ce nom
  error.status = 400;
  error.errors = errors;
  return error;
}

export function validatePost(input, { partial = false } = {}) {
  // partial = true pour un PUT : on ne vérifie que les champs réellement envoyés.
  const source = input && typeof input === 'object' ? input : {};
  const errors = {}; // on collecte TOUTES les erreurs avant de les renvoyer
  const clean = {}; // objet nettoyé (trim) et ne contenant que les champs autorisés

  const has = (name) => Object.hasOwn(source, name);

  // --- Titre : chaîne obligatoire, 120 caractères maximum ---
  if (!has('title')) {
    if (!partial) errors.title = { message: 'Le titre est obligatoire' };
  } else if (typeof source.title !== 'string' || !source.title.trim()) {
    errors.title = { message: 'Le titre est obligatoire' };
  } else if (source.title.trim().length > 120) {
    errors.title = { message: 'Le titre ne peut pas dépasser 120 caractères' };
  } else {
    clean.title = source.title.trim();
  }

  // --- Auteur : chaîne obligatoire ---
  if (!has('author')) {
    if (!partial) errors.author = { message: "L'auteur est obligatoire" };
  } else if (typeof source.author !== 'string' || !source.author.trim()) {
    errors.author = { message: "L'auteur est obligatoire" };
  } else {
    clean.author = source.author.trim();
  }

  // --- Contenu : chaîne obligatoire, 20 caractères minimum ---
  if (!has('content')) {
    if (!partial) errors.content = { message: 'Le contenu est obligatoire' };
  } else if (typeof source.content !== 'string' || !source.content.trim()) {
    errors.content = { message: 'Le contenu est obligatoire' };
  } else if (source.content.trim().length < 20) {
    errors.content = { message: 'Le contenu doit contenir au moins 20 caractères' };
  } else {
    clean.content = source.content.trim();
  }

  // --- Tags : tableau de chaînes, tableau vide par défaut ---
  if (!has('tags')) {
    if (!partial) clean.tags = [];
  } else if (!Array.isArray(source.tags)) {
    errors.tags = { message: 'Les tags doivent être un tableau' };
  } else if (!source.tags.every((tag) => typeof tag === 'string')) {
    errors.tags = { message: 'Chaque tag doit être une chaîne de caractères' };
  } else {
    // On nettoie chaque tag et on écarte les chaînes vides après trim.
    clean.tags = source.tags.map((tag) => tag.trim()).filter(Boolean);
  }

  // --- Catégorie : 'Autre' par défaut, sinon doit être dans la liste fermée ---
  if (!has('category')) {
    if (!partial) clean.category = 'Autre';
  } else if (!CATEGORIES.includes(source.category)) {
    errors.category = { message: `Catégorie invalide : '${source.category}'` };
  } else {
    clean.category = source.category;
  }

  // Remarque : 'views', '_id' et les horodatages ne sont JAMAIS dans clean.
  // Un utilisateur ne peut donc pas fixer lui-même le nombre de vues.

  // S'il y a au moins une erreur, on jette : asyncHandler la transmet à errorMiddleware.
  if (Object.keys(errors).length > 0) throw makeValidationError(errors);

  return clean;
}
