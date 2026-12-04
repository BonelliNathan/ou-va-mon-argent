import { useJson } from '../lib/data';
import type { AideApp } from '../lib/types';

export function useAide(actif = true) {
  return useJson<AideApp>('aide-app.json', actif);
}
