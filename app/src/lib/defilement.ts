// Profondeur de défilement d'une page, par paliers : pure, testée par defilement.test.ts.

/** Paliers de profondeur envoyés à la mesure d'audience (part de la page déjà vue). */
export const PROFONDEURS = [25, 50, 75, 100] as const;

/** Paliers atteints quand le bas de l'écran est à `scrollY + hauteurVue` sur une page haute de `hauteurPage` (pixels). */
export function profondeursAtteintes(scrollY: number, hauteurVue: number, hauteurPage: number): number[] {
  if (!(hauteurPage > 0)) return [];
  const pourcent = Math.round(((scrollY + hauteurVue) / hauteurPage) * 100);
  return PROFONDEURS.filter((palier) => pourcent >= palier);
}
