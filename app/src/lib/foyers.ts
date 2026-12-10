// « Tu paies plus d'impôt sur le revenu qu'environ X % des foyers » : on compte les dixièmes de foyers dont l'impôt
// net moyen est inférieur au tien. Données : src/data/deciles-ir.json (data/foyers/build_deciles_ir.py, DGFiP Stat n° 41).

export type DecilesIr = {
  meta: { source: string; url: string; onglet: string; annee_revenus: number };
  dixiemes: { dixieme: number; ir_net_moyen: number }[];
};

/** Part des foyers (en %, multiple de 10) dont l'impôt net moyen du dixième est inférieur à `impot`. null si impôt nul ou si aucun dixième n'est dépassé. */
export function partFoyersDepasses(impot: number, d: DecilesIr): number | null {
  if (!(impot > 0)) return null;
  const depasses = d.dixiemes.filter((x) => x.ir_net_moyen < impot).length;
  return depasses > 0 ? (depasses * 100) / d.dixiemes.length : null;
}
