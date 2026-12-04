// Lecture des tokens CSS pour Recharts (SVG) : la source de vérité reste styles/tokens.css.
import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const read = (name: string, fallback: string) => {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
};

export type ChartTheme = {
  series: string[];
  muted: string;
  accent: string;
  brand: string;
  grid: string;
  axis: string;
  ink: string;
  fontSize: number;
  animate: boolean;
  duration: number;
};

export function useChartTheme(narrow = false): ChartTheme {
  const reduce = useReducedMotion();
  // Relit les tokens quand le thème (attribut data-theme) change.
  const [themeTick, setThemeTick] = useState(0);
  useEffect(() => {
    const mo = new MutationObserver(() => setThemeTick((t) => t + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return useMemo(() => {
    const series = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => read(`--chart-${i}`, '#2b3fd6'));
    const dur = parseInt(read('--dur-4', '900ms'), 10);
    return {
      series,
      muted: read('--chart-muted', '#b9bfd3'),
      accent: read('--c-accent', '#e2552d'),
      brand: read('--c-brand', '#2b3fd6'),
      grid: read('--chart-grid', '#e7e3d8'),
      axis: read('--chart-axis', '#5d6378'),
      ink: read('--c-ink', '#14182b'),
      fontSize: narrow ? 11 : 12,
      animate: !reduce && dur > 0,
      duration: Number.isFinite(dur) && dur > 0 ? dur : 0,
    };
  }, [reduce, narrow, themeTick]);
}
