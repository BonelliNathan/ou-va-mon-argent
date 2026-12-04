import { useJson } from '../lib/data';
import type { Simulateur } from '../lib/budget';

export function useSimulateur(actif = true) {
  return useJson<Simulateur>('simulateur.json', actif);
}
