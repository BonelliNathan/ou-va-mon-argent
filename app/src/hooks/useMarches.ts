import { useEffect, useState } from 'react';
import type { Marches } from '../lib/types';

export function useMarches() {
  const [data, setData] = useState<Marches | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    fetch('/offre-unique.json')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j: Marches) => { if (!off) setData(j); })
      .catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, []);
  return { data, error };
}
