import { useJson } from '../lib/data';
import type { Marches } from '../lib/types';

export function useMarches(actif = true) {
  return useJson<Marches>('offre-unique.json', actif);
}
