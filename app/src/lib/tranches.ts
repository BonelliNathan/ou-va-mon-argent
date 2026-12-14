// Tranches de revenu et d'impôt envoyées à la mesure d'audience : jamais un montant exact, seulement un intervalle.
// Fonctions pures, testées par tranches.test.ts. Les seuils sont des constantes réglables ici.

/** Bornes hautes des tranches de revenu brut mensuel (€), de la plus basse à la plus haute. */
export const SEUILS_REVENU = [1500, 2500, 4000, 6000] as const;
/** Largeur d'un palier d'impôt sur le revenu (€ par an). */
export const PALIER_IMPOT = 1000;
/** Au-delà de ce nombre de paliers, l'impôt tombe dans la dernière tranche (« >10000 »). */
export const PALIERS_IMPOT_MAX = 10;
export const TRANCHE_INCONNUE = 'inconnu';

const premierSeuil = SEUILS_REVENU[0];
const dernierSeuil = SEUILS_REVENU[SEUILS_REVENU.length - 1];

/**
 * Tranche de revenu brut mensuel : « <1500 » (strictement en dessous), « 1500-2500 » (bornes comprises)…
 * puis « >6000 » (strictement au-dessus). Valeur absente ou invalide : « inconnu ».
 */
export function trancheRevenu(brutMensuel: number | null | undefined): string {
  if (brutMensuel == null || !Number.isFinite(brutMensuel) || brutMensuel < 0) return TRANCHE_INCONNUE;
  if (brutMensuel < premierSeuil) return `<${premierSeuil}`;
  if (brutMensuel > dernierSeuil) return `>${dernierSeuil}`;
  // Pile sur le premier seuil : la borne basse de la première tranche fermée (index 0 → on prend l'index 1).
  const i = Math.max(1, SEUILS_REVENU.findIndex((seuil) => brutMensuel <= seuil));
  return `${SEUILS_REVENU[i - 1]}-${SEUILS_REVENU[i]}`;
}

/** Tranche d'impôt sur le revenu par paliers de 1000 € par an : « 0-1000 » (1000 compris), « 1000-2000 »… puis « >10000 ». */
export function trancheImpot(impotAnnuel: number | null | undefined): string {
  if (impotAnnuel == null || !Number.isFinite(impotAnnuel) || impotAnnuel < 0) return TRANCHE_INCONNUE;
  const palier = Math.max(0, Math.ceil(impotAnnuel / PALIER_IMPOT) - 1);
  if (palier >= PALIERS_IMPOT_MAX) return `>${PALIERS_IMPOT_MAX * PALIER_IMPOT}`;
  return `${palier * PALIER_IMPOT}-${(palier + 1) * PALIER_IMPOT}`;
}
