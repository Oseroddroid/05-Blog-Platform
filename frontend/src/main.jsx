// Point d'entrée du frontend : c'est ici que React prend la main sur index.html.

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { PostProvider } from './context/PostContext.jsx';
import './styles.css';

// createRoot remplace l'ancien ReactDOM.render (API React 18).
ReactDOM.createRoot(document.getElementById('root')).render(
  // StrictMode active des vérifications supplémentaires en développement.
  <React.StrictMode>
    {/* BrowserRouter fournit le routage à toute l'application. */}
    <BrowserRouter>
      {/* PostProvider rend le state des articles disponible partout. */}
      <PostProvider>
        <App />
      </PostProvider>
    </BrowserRouter>
  </React.StrictMode>
);
