// Mesure d'audience de la navigation : pages vues, changement de mode, profondeur de défilement, sections vues,
// clics sur les liens vers les sources. Une seule fois par session pour le défilement et les sections.
import { useEffect, useRef } from 'react';
import { definirContexte, track, trackUneFois } from '../lib/analytics';
import { profondeursAtteintes } from '../lib/defilement';
import type { RouteDef } from '../routes';

/** Où se trouve un lien : dans une info-bulle, dans une section à identifiant, ou ailleurs sur la page. */
function contexteDuLien(lien: Element): string {
  if (lien.closest('[role="tooltip"]')) return 'info-bulle';
  return lien.closest('section[id]')?.id ?? 'page';
}

function suivreLiensSources(e: MouseEvent) {
  const lien = (e.target as Element).closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
  if (!lien) return;
  const adresse = new URL(lien.href, window.location.href);
  if (adresse.host === window.location.host) return;
  track('source_link_clicked', { source_domain: adresse.hostname, context: contexteDuLien(lien) });
}

function suivreDefilement(page: string) {
  const surDefilement = () => {
    const racine = document.documentElement;
    for (const depth of profondeursAtteintes(window.scrollY, window.innerHeight, racine.scrollHeight)) {
      trackUneFois(`defilement:${page}:${depth}`, 'scroll_depth', { depth });
    }
  };
  window.addEventListener('scroll', surDefilement, { passive: true });
  return () => window.removeEventListener('scroll', surDefilement);
}

/** Sections à identifiant : « vue » dès qu'elle entre dans les 60 % hauts de l'écran. Les sections chargées plus tard sont prises au vol. */
function suivreSections(page: string) {
  const racine = document.getElementById('contenu');
  if (!racine) return () => {};
  const vue = new IntersectionObserver((entrees) => {
    for (const { isIntersecting, target } of entrees) {
      if (isIntersecting) trackUneFois(`section:${page}:${target.id}`, 'section_viewed', { section_id: target.id });
    }
  }, { rootMargin: '0px 0px -40% 0px' });
  const observerNouvelles = () => racine.querySelectorAll('section[id]').forEach((s) => vue.observe(s));
  observerNouvelles();
  const nouvelles = new MutationObserver(observerNouvelles);
  nouvelles.observe(racine, { childList: true, subtree: true });
  return () => { vue.disconnect(); nouvelles.disconnect(); };
}

export function useSuiviPages(route: RouteDef) {
  const precedente = useRef<RouteDef | null>(null);
  useEffect(() => {
    document.addEventListener('click', suivreLiensSources);
    return () => document.removeEventListener('click', suivreLiensSources);
  }, []);
  useEffect(() => {
    definirContexte({ page: route.page, mode: route.mode });
    const avant = precedente.current;
    if (avant && avant.page === route.page && avant.mode !== route.mode) track('mode_switched', { from: avant.mode, to: route.mode });
    precedente.current = route;
    track('$pageview');
    const arreterDefilement = suivreDefilement(route.page);
    const arreterSections = suivreSections(route.page);
    return () => { arreterDefilement(); arreterSections(); };
  }, [route]);
}
