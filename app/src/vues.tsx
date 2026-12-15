import { lazy, type ComponentProps, type ComponentType } from 'react';
import type { Mode, Sujet } from './lib/types';

/**
 * Vues chargées à la demande : Recharts (le plus gros fichier) n'est téléchargé que sur les pages qui ont un graphique.
 * `precharger()` est appelé avant le premier rendu (main.tsx) : la vue est alors prête et s'affiche sans écran vide.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aLaDemande<C extends ComponentType<any>>(charger: () => Promise<C>) {
  let Pret: C | null = null;
  let enCours: Promise<C> | null = null;
  const precharger = () => (enCours ??= charger().then((c) => (Pret = c)));
  const Paresseux = lazy(() => precharger().then((c) => ({ default: c })));
  function Vue(props: ComponentProps<C>) {
    const V = (Pret ?? Paresseux) as ComponentType<ComponentProps<C>>;
    return <V {...props} />;
  }
  return [Vue, precharger] as const;
}

export const [SimpleView, prechargerSimple] = aLaDemande(() => import('./components/SimpleView').then((m) => m.SimpleView));
export const [DetailedView, prechargerDetaille] = aLaDemande(() => import('./components/DetailedView').then((m) => m.DetailedView));
export const [MarchesView, prechargerMarches] = aLaDemande(() => import('./components/MarchesView').then((m) => m.MarchesView));
export const [PrixUnitairesView, prechargerPrix] = aLaDemande(() => import('./components/PrixUnitairesView').then((m) => m.PrixUnitairesView));

// Pages guides : préchargées comme les vues, pour que le premier rendu reprenne le HTML pré-rendu sans squelette (pas de décalage).
export const [Guide, prechargerGuide] = aLaDemande(() => import('./components/Guide').then((m) => m.Guide));
export const [DettePublique, prechargerDette] = aLaDemande(() => import('./components/DettePublique').then((m) => m.DettePublique));
export const [Tva, prechargerTva] = aLaDemande(() => import('./components/Tva').then((m) => m.Tva));

/** Vue à précharger pour une page donnée (aucune pour Mon argent et les pages de texte). */
export function prechargerVue(page: Sujet | string, mode: Mode): Promise<unknown> {
  if (page === 'aide') return mode === 'simple' ? prechargerSimple() : prechargerDetaille();
  if (page === 'marches') return prechargerMarches();
  if (page === 'prix') return prechargerPrix();
  if (page === 'guide') return prechargerGuide();
  if (page === 'dette') return prechargerDette();
  if (page === 'tva') return prechargerTva();
  return Promise.resolve();
}
