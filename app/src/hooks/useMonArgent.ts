// État du simulateur « Où va mon argent ». Tout reste dans le navigateur ; mémorisation locale seulement si demandée.
import { useEffect, useMemo, useRef, useState } from 'react';
import { estimerFoyer, type EstimationFoyer, type Situation } from '../lib/impot';

export type Saisie = {
  mode: 'impot' | 'salaire';
  impot: string;
  situation: Situation;
  enfants: number;
  parentIsole: boolean;
  brut1: string;
  brut2: string;
};
const KEY = 'ovma-mon-argent';
const VIDE: Saisie = { mode: 'impot', impot: '', situation: 'seul', enfants: 0, parentIsole: false, brut1: '', brut2: '' };

/** « 2 340,50 € » ou « 2340 » → 2340.5 ; vide ou invalide → null. */
export function lireMontant(s: string): number | null {
  const t = s.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function charger(): Saisie | null {
  try { const v = localStorage.getItem(KEY); return v ? { ...VIDE, ...JSON.parse(v) } : null; } catch { return null; }
}

/** Lien partagé « ?impot=2340 » : seul le montant de l'impôt est lu, rien d'autre. */
function depuisLien(): Saisie | null {
  try {
    const v = new URLSearchParams(window.location.search).get('impot');
    const n = v == null ? null : lireMontant(v);
    return n != null && n <= 10_000_000 ? { ...VIDE, mode: 'impot', impot: String(Math.round(n)) } : null;
  } catch { return null; }
}

export type MonArgent = {
  saisie: Saisie;
  set: (p: Partial<Saisie>) => void;
  memoriser: boolean;
  setMemoriser: (v: boolean) => void;
  effacer: () => void;
  /** Impôt retenu (€ par an), null tant que rien n'est saisi. */
  impot: number | null;
  estimation: EstimationFoyer | null;
};

export function useMonArgent(): MonArgent {
  const initial = useMemo(charger, []);
  const lien = useMemo(depuisLien, []);
  const [saisie, setSaisie] = useState<Saisie>(lien ?? initial ?? VIDE);
  const [memoriser, setMemoriser] = useState(initial != null);
  // Tant que la saisie vient d'un lien partagé, on ne touche pas à ce qui est mémorisé sur l'appareil.
  const vientDuLien = useRef(lien != null);
  useEffect(() => {
    if (vientDuLien.current) return;
    try {
      if (memoriser) localStorage.setItem(KEY, JSON.stringify(saisie));
      else localStorage.removeItem(KEY);
    } catch { /* stockage indisponible : on continue sans */ }
  }, [saisie, memoriser]);
  const estimation = useMemo(() => {
    if (saisie.mode !== 'salaire') return null;
    const b1 = lireMontant(saisie.brut1);
    const b2 = saisie.situation === 'couple' ? lireMontant(saisie.brut2) : null;
    if (b1 == null && b2 == null) return null;
    return estimerFoyer({ situation: saisie.situation, enfants: saisie.enfants, parentIsole: saisie.parentIsole, bruts: [b1 ?? 0, ...(saisie.situation === 'couple' ? [b2 ?? 0] : [])] });
  }, [saisie]);
  const impot = saisie.mode === 'impot' ? lireMontant(saisie.impot) : estimation ? estimation.ir.impot : null;
  return {
    saisie,
    set: (p) => { vientDuLien.current = false; setSaisie((s) => ({ ...s, ...p })); },
    memoriser,
    setMemoriser: (v) => { vientDuLien.current = false; setMemoriser(v); },
    effacer: () => { vientDuLien.current = false; setSaisie(VIDE); setMemoriser(false); },
    impot,
    estimation,
  };
}
