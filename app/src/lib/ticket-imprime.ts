/** Impression du ticket : attribut sur <html> et filet de sécurité, partagés par main.tsx et App.tsx. */
let filet = 0;

export function marquerTicketImprime() {
  document.documentElement.setAttribute('data-ticket-imprime', '');
}

/** Filet si l'animation n'envoie pas animationend (reduced-motion, page sans ticket). */
export function armerFiletImpression(ms = 2500) {
  window.clearTimeout(filet);
  filet = window.setTimeout(marquerTicketImprime, ms);
}

/** Rejouer l'impression (changement de page) : --deja à 0, attribut retiré, filet réarmé. */
export function relancerImpressionTicket() {
  document.documentElement.style.setProperty('--deja', '0ms');
  document.documentElement.removeAttribute('data-ticket-imprime');
  armerFiletImpression();
}
