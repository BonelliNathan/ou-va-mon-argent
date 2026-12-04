// Briques Recharts du design system : ticks qui passent à la ligne, props d'axes communes.
import type { ChartTheme } from './theme';

/** Découpe un libellé en lignes de `max` caractères (≤ `lines` lignes, ellipse sinon). */
export function wrapLabel(s: string, max: number, lines = 2): string[] {
  const words = s.split(/\s+/);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length <= lines) return out.map((l) => (l.length > max + 3 ? l.slice(0, max + 2) + '…' : l));
  const res = out.slice(0, lines);
  const last = res[lines - 1];
  res[lines - 1] = (last.length > max ? last.slice(0, max) : last).replace(/[\s,;:·-]+$/, '') + '…';
  return res;
}

type TickProps = { x?: number | string; y?: number | string; payload?: { value: string }; max: number; theme: ChartTheme; lines?: number };
/** Tick d'axe Y catégoriel : texte aligné à droite, sur 1 à 2 lignes. */
export function WrapTick({ x = 0, y = 0, payload, max, theme, lines = 2 }: TickProps) {
  const parts = wrapLabel(String(payload?.value ?? ''), max, lines);
  const lh = theme.fontSize + 2;
  const y0 = Number(y) - ((parts.length - 1) * lh) / 2;
  return (
    <text x={Number(x) - 6} y={y0} textAnchor="end" fill={theme.axis} fontSize={theme.fontSize} dominantBaseline="central">
      <title>{payload?.value}</title>
      {parts.map((p, i) => (
        <tspan key={i} x={Number(x) - 6} dy={i === 0 ? 0 : lh}>{p}</tspan>
      ))}
    </text>
  );
}

export const axisProps = (t: ChartTheme) => ({
  tick: { fill: t.axis, fontSize: t.fontSize },
  axisLine: false,
  tickLine: false,
});

type EndProps = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: string | number; fill: string; fontSize: number };
/** Étiquette en bout de barre : un seul élément <text>, donc jamais coupée sur deux lignes. */
export function EndLabel({ x = 0, y = 0, width = 0, height = 0, value, fill, fontSize }: EndProps) {
  const w = Number(width);
  const left = w < 0 ? Number(x) + w : Number(x);
  return (
    <text x={left + Math.abs(w) + 6} y={Number(y) + Number(height) / 2} dominantBaseline="central" fill={fill} fontSize={fontSize} fontWeight={600} style={{ whiteSpace: 'nowrap' }}>
      {value}
    </text>
  );
}
