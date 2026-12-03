import { useEffect, useState } from 'react';
import type { PrixUnitaires } from '../lib/types';

export function usePrixUnitaires() {
  const [data, setData] = useState<PrixUnitaires | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    fetch('/prix-unitaires.json')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j: PrixUnitaires) => { if (!off) setData(j); })
      .catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, []);
  return { data, error };
}
