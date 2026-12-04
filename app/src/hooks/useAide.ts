import { useJson } from '../lib/data';
import type { AideApp } from '../lib/types';

export function useAide() {
  return useJson<AideApp>('aide-app.json');
}
