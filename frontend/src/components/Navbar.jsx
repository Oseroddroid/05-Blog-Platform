// Barre de navigation commune à toutes les pages.
// Link = navigation côté client (pas de rechargement de la page).

import { Link, NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* NavLink ajoute automatiquement la classe "active" sur la route courante. */}
        <Link to="/" className="brand">
          <span className="brand-icon">✍️</span>
          <span>Mon Blog</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Articles
          </NavLink>
          <NavLink
            to="/new"
            className={({ isActive }) => `btn btn-small ${isActive ? 'btn-active' : ''}`}
          >
            + Nouvel article
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
