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

export type FocusShapeProps = {
  x?: number; y?: number; width?: number; height?: number; index?: number; fill?: string; fillOpacity?: number;
  radius?: number | [number, number, number, number];
  payload?: unknown;
  onActivate: (index: number, payload: unknown) => void;
  ariaFor: (index: number, payload: unknown) => string;
};

/**
 * Barre de graphe atteignable au clavier : Tab pour la parcourir, Entrée / Espace pour l'activer
 * (même effet que le clic). Anneau de focus visible uniquement au clavier (:focus-visible).
 */
export function FocusableBarShape(props: FocusShapeProps) {
  const { x = 0, y = 0, width = 0, height = 0, index = 0, fill, fillOpacity, radius, payload, onActivate, ariaFor } = props;
  const r = Array.isArray(radius) ? radius[1] : typeof radius === 'number' ? radius : 0;
  const w = Math.max(width, 0);
  const h = Math.max(height, 0);
  const rr = Math.min(r, w / 2, h / 2);
  const d = `M${x},${y} H${x + w - rr} A${rr},${rr} 0 0 1 ${x + w},${y + rr} V${y + h - rr} A${rr},${rr} 0 0 1 ${x + w - rr},${y + h} H${x} Z`;
  return (
    <g
      className="ui-bar-focus"
      tabIndex={0}
      role="button"
      aria-label={ariaFor(index, payload)}
      ref={(el) => {
        if (!el) return;
        // Écouteur natif : le focus SVG ne passe pas toujours par la délégation d'événements de React.
        el.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onActivate(index, payload);
          }
        };
      }}
    >
      <path d={d} fill={fill} fillOpacity={fillOpacity} />
      <rect className="ui-bar-focus__ring" x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rr + 3} />
    </g>
  );
}
