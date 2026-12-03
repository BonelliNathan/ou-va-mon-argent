export function frNum(n: number | null | undefined, d = 0): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d });
}
