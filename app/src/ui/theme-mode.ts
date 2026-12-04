// Thème clair / sombre : préférence système par défaut, choix mémorisé (localStorage « ovma-theme »).
import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
const KEY = 'ovma-theme';

function stored(): ThemeMode | null {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch { return null; }
}
const system = (): ThemeMode => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function apply(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#0f1220' : '#f6f4ee');
}

export function useThemeMode() {
  const [mode, setMode] = useState<ThemeMode>(() => stored() ?? system());
  const [manual, setManual] = useState(() => stored() != null);
  useEffect(() => { apply(mode); }, [mode]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => { if (!stored()) setMode(system()); };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [manual]);
  const toggle = useCallback(() => {
    setMode((m) => {
      const n: ThemeMode = m === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, n); } catch { /* stockage indisponible : choix valable pour la session */ }
      return n;
    });
    setManual(true);
  }, []);
  return { mode, toggle };
}
