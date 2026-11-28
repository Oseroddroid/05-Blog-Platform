// Zone de recherche, filtre par tag et tri. Composant « contrôlé » :
// sa valeur vient des props et chaque changement remonte au parent (PostList).

export default function SearchBar({ search, tag, sort, onChange }) {
  // Une seule fonction pour tous les champs : on utilise l'attribut name de l'input.
  const handle = (event) => {
    const { name, value } = event.target;
    onChange(name, value);
  };

  return (
    <section className="search-bar">
      <input
        type="search"
        name="search"
        placeholder="Rechercher un titre ou un contenu…"
        value={search}
        onChange={handle}
        aria-label="Rechercher"
      />

      <input
        type="search"
        name="tag"
        placeholder="Filtrer par tag (ex. react)"
        value={tag}
        onChange={handle}
        aria-label="Filtrer par tag"
      />

      <select name="sort" value={sort} onChange={handle} aria-label="Trier">
        <option value="recent">Plus récents</option>
        <option value="popular">Les plus lus</option>
        <option value="titre">Titre (A→Z)</option>
      </select>
    </section>
  );
}
