import { useEffect, useState } from 'react';
import type { Simulateur } from '../lib/budget';

export function useSimulateur() {
  const [data, setData] = useState<Simulateur | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    fetch('/simulateur.json')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j: Simulateur) => { if (!off) setData(j); })
      .catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, []);
  return { data, error };
}
