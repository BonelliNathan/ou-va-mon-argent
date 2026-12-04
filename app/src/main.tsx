import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/app.css';
import App from './App.tsx';
import { loadJson } from './lib/data';
import { findRoute, legacyHash } from './routes';
import { prechargerVue } from './vues';

// Le HTML pré-rendu de la page est déjà affiché. On précharge les données de la page avant le premier rendu React,
// pour qu'il reprenne le même contenu (pas d'écran de chargement entre le HTML statique et l'application).
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const chemin = legacyHash(window.location.hash) ?? (window.location.pathname.slice(base.length) || '/');
const route = findRoute(chemin);
// Ouverture en cascade (CSS) : React recrée les éléments du HTML pré-rendu ; --deja (temps écoulé depuis le premier
// affichage, en négatif) fait reprendre leurs animations au même point au lieu de les rejouer.
const posDeja = () => {
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
  if (fcp != null) document.documentElement.style.setProperty('--deja', `-${Math.round(performance.now() - fcp)}ms`);
};
Promise.allSettled([...route.data.map((f) => loadJson(f)), prechargerVue(route.page, route.mode)]).then(() => {
  posDeja();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
