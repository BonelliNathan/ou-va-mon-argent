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
import { armerFiletImpression, marquerTicketImprime } from './lib/ticket-imprime';
import { initAnalytics } from './lib/analytics';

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
// Impression du ticket : à la fin de l'animation, <html data-ticket-imprime> (le ticket recréé par une bascule
// Simple/Détaillé reste statique). App.tsx retire l'attribut à chaque changement de page pour rejouer l'impression.
document.addEventListener('animationend', (e) => { if (e.animationName === 'ticket-imprime' && e.target instanceof Element && document.contains(e.target)) marquerTicketImprime(); });
// Filet de sécurité (animation absente : reduced-motion, page sans ticket) après la durée max de l'impression.
armerFiletImpression();
// Mesure d'audience sans cookie (production seulement) : chargée à part, elle ne retarde pas le premier rendu.
initAnalytics();

Promise.allSettled([...route.data.map((f) => loadJson(f)), prechargerVue(route.page, route.mode)]).then(() => {
  posDeja();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
