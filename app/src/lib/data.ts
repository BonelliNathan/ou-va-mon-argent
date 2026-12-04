// Chargement des fichiers JSON du site, avec cache : main.tsx précharge ceux de la page avant le premier rendu,
// pour que le rendu client reprenne exactement le HTML pré-rendu (pas d'écran de chargement intermédiaire).
import { useEffect, useState } from 'react';

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();

/** Adresse d'un fichier du dossier public, en tenant compte du chemin de base (BASE_PATH). */
export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;

export function loadJson<T>(file: string): Promise<T> {
  if (cache.has(file)) return Promise.resolve(cache.get(file) as T);
  let p = pending.get(file);
  if (!p) {
    p = fetch(asset(file))
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => { cache.set(file, j); return j; })
      .finally(() => pending.delete(file));
    pending.set(file, p);
  }
  return p as Promise<T>;
}

/** Charge un fichier JSON de public/. `actif` à false : rien n'est téléchargé (page qui n'en a pas besoin). */
export function useJson<T>(file: string, actif = true) {
  const [data, setData] = useState<T | null>(() => (cache.get(file) as T) ?? null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (data || !actif) return;
    let off = false;
    loadJson<T>(file).then((j) => { if (!off) setData(j); }).catch((e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [file, data, actif]);
  return { data, error, loading: !data && !error };
}
