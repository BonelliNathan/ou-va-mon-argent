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
  const ticketT0 = window.__ovmaTicketT0?.();
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
  const t0 = ticketT0 ?? fcp;
  if (t0 == null) return;
  const elapsed = performance.now() - t0;
  document.documentElement.style.setProperty('--deja', `-${Math.round(elapsed)}ms`);
  // Ticket déjà entièrement sorti avant le premier rendu React : on le laisse statique.
  if (ticketT0 != null && elapsed >= 1400) marquerTicketImprime();
};
// Impression du ticket : une seule fois par chargement. À la fin de l'animation, <html data-ticket-imprime> :
// un ticket recréé ensuite (bascule Simple/Détaillé, navigation interne) reste statique.
const marquerTicketImprime = () => document.documentElement.setAttribute('data-ticket-imprime', '');
document.addEventListener('animationend', (e) => { if (e.animationName === 'ticket-imprime') marquerTicketImprime(); });
// Filet de sécurité (animation absente : reduced-motion, page sans ticket) après la durée max de l'impression.
window.setTimeout(marquerTicketImprime, 2500);

Promise.allSettled([...route.data.map((f) => loadJson(f)), prechargerVue(route.page, route.mode)]).then(() => {
  posDeja();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
