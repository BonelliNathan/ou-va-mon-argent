import { useJson } from '../lib/data';
import type { PrixUnitaires } from '../lib/types';

export function usePrixUnitaires(actif = true) {
  return useJson<PrixUnitaires>('prix-unitaires.json', actif);
}
