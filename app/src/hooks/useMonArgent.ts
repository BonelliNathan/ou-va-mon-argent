// État du simulateur « Où va mon argent » (questionnaire complet). Tout reste dans le navigateur, en mémoire :
// seules des tranches partent vers la mesure d'audience. Un lien partagé (?rev=…&cou=…, ou l'ancien ?impot=2340) pré-remplit les réponses.
import { useMemo, useState } from 'react';
import type { Resultat } from '../lib/fiscalite';
import { depuisParams, estVue, simuler, type ModeSim, type Reponses, type Resolution } from '../lib/questionnaire';

/** « 2 340,50 € » ou « 2340 » → 2340.5 ; vide ou invalide → null. */
export function lireMontant(s: string): number | null {
  const t = s.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function initiales(): Reponses {
  try {
    // Ancienne version : mémorisation locale facultative. Elle n'existe plus ; on efface ce qui restait sur l'appareil.
    localStorage.removeItem('ovma-mon-argent');
  } catch { /* stockage indisponible */ }
  try { return depuisParams(window.location.search) ?? {}; } catch { return {}; }
}

export type MonArgent = {
  reponses: Reponses;
  set: (p: Partial<Reponses>) => void;
  effacer: () => void;
  mode: ModeSim;
  res: Resultat;
  resolution: Resolution;
  /** Impôt sur le revenu retenu (€ par an), null tant que ni le revenu ni l'impôt ne sont connus. */
  impot: number | null;
};

export function useMonArgent(mode: ModeSim): MonArgent {
  const [reponses, setReponses] = useState<Reponses>(initiales);
  const { res, resolution } = useMemo(() => simuler(reponses, mode), [reponses, mode]);
  const connu = reponses.impot != null || estVue('revenu', reponses);
  return {
    reponses,
    set: (p) => setReponses((r) => ({ ...r, ...p })),
    effacer: () => setReponses({}),
    mode,
    res,
    resolution,
    impot: connu ? res.ir : null,
  };
}
