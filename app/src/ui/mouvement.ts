// Préférence « réduire les animations » du système, sans bibliothèque (remplace useReducedMotion de motion).
import { useSyncExternalStore } from 'react';

const REQ = '(prefers-reduced-motion: reduce)';
const abonner = (f: () => void) => {
  const mq = window.matchMedia(REQ);
  mq.addEventListener('change', f);
  return () => mq.removeEventListener('change', f);
};

/** true si l'utilisateur a demandé moins d'animations. */
export function useReduit(): boolean {
  return useSyncExternalStore(abonner, () => window.matchMedia(REQ).matches, () => false);
}
