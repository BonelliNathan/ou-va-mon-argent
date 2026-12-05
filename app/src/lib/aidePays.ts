import type { Pays } from './types';

/** Aide « versée » à un pays en 2024 (M USD) : dons + prêts décaissés, avant remboursements. Jamais négative. */
export function verse(p: Pick<Pays, 'net_2024' | 'brut_2024'>): number {
  return Math.max(p.brut_2024 ?? p.net_2024 ?? 0, 0);
}

/** Remboursements de prêts reçus de ce pays en 2024 (M USD) : versé brut − net. 0 si le pays ne rembourse rien. */
export function remboursements(p: Pick<Pays, 'net_2024' | 'brut_2024'>): number {
  if (p.brut_2024 == null || p.net_2024 == null) return 0;
  return Math.max(p.brut_2024 - p.net_2024, 0);
}

/** Phrase d'explication d'un solde net négatif (pas une « aide négative » : des remboursements supérieurs aux versements). */
export function expliqueNet(p: Pick<Pays, 'nom' | 'net_2024' | 'brut_2024'>, fr: (n: number, d: number) => string): string {
  const net = p.net_2024 ?? 0;
  return `En 2024, la France a versé ${fr(verse(p), 1)} M $ à ${p.nom} et a reçu ${fr(remboursements(p), 1)} M $ de remboursements de prêts anciens : solde net ${fr(net, 1)} M $. Ce n’est pas une aide négative : seul le versé est de l’aide, les remboursements sont comptés à part.`;
}
