// Filtre de catégorie, séparé de la recherche pour garder des composants courts.
// La chaîne vide signifie « toutes les catégories » et est ignorée par le backend.

const CATEGORIES = ['', 'Technologie', 'Design', 'Productivité', 'Voyage', 'Cuisine', 'Autre'];

export default function CategoryFilter({ category, onChange }) {
  return (
    <div className="category-filter">
      <label htmlFor="category">Catégorie</label>
      <select
        id="category"
        name="category"
        value={category}
        onChange={(event) => onChange('category', event.target.value)}
      >
        {CATEGORIES.map((item) => (
          <option key={item} value={item}>
            {item === '' ? 'Toutes les catégories' : item}
          </option>
        ))}
      </select>
    </div>
  );
}
