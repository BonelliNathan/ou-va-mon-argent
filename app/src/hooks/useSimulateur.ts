import { useJson } from '../lib/data';
import type { Simulateur } from '../lib/budget';

export function useSimulateur() {
  return useJson<Simulateur>('simulateur.json');
}
