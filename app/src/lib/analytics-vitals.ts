// Indicateurs de vitesse réelle (Core Web Vitals) : FCP, LCP, CLS, INP, mesurés avec PerformanceObserver.
// Même nom d'événement et mêmes propriétés que posthog-js (extension web-vitals) : $web_vitals, $web_vitals_LCP_value, $web_vitals_LCP_event…
// Sans l'attribution (élément, phases) que posthog-js ajoutait à LCP et INP.

export type NomIndicateur = 'CLS' | 'FCP' | 'INP' | 'LCP';
export interface Indicateur { name: NomIndicateur; value: number; delta: number; rating: 'good' | 'needs-improvement' | 'poor'; id: string; navigationType: string }

/** Seuils publiés par web.dev : [bon jusqu'à, mauvais à partir de]. */
const SEUILS: Record<NomIndicateur, [number, number]> = { CLS: [0.1, 0.25], FCP: [1800, 3000], INP: [200, 500], LCP: [2500, 4000] };

export function noter(nom: NomIndicateur, valeur: number): Indicateur['rating'] {
  const [bon, mauvais] = SEUILS[nom];
  return valeur <= bon ? 'good' : valeur <= mauvais ? 'needs-improvement' : 'poor';
}

/** CLS : somme du pire groupe de décalages (groupes séparés de moins de 1 s, 5 s au plus). */
export function pireGroupeCls(decalages: { startTime: number; value: number }[]): number {
  let pire = 0; let groupe = 0; let debut = -Infinity; let dernier = -Infinity;
  for (const d of decalages) {
    if (d.startTime - dernier > 1000 || d.startTime - debut > 5000) { groupe = 0; debut = d.startTime; }
    groupe += d.value; dernier = d.startTime;
    pire = Math.max(pire, groupe);
  }
  return pire;
}

/** INP : l'interaction la plus lente, ou la 98e centile au-delà de 50 interactions. */
export function valeurInp(durees: number[]): number {
  const triees = [...durees].sort((a, b) => b - a);
  return triees[Math.min(triees.length - 1, Math.floor(triees.length / 50))] ?? 0;
}

const identifiant = () => 'v1-' + Date.now() + '-' + Math.floor(Math.random() * 9e12 + 1e12);

function observer(type: string, rappel: (entrees: PerformanceEntry[]) => void, extra: Record<string, unknown> = {}) {
  try {
    new PerformanceObserver((liste) => rappel(liste.getEntries())).observe({ type, buffered: true, ...extra } as PerformanceObserverInit);
  } catch { /* type non géré par ce navigateur */ }
}

/** Démarre la mesure ; rapporter est appelé une seule fois, quand la page passe en arrière-plan ou se ferme. */
export function mesurerIndicateurs(rapporter: (indicateurs: Indicateur[]) => void) {
  const fcp: number[] = []; const lcp: number[] = []; const decalages: { startTime: number; value: number }[] = []; const interactions = new Map<number, number>();
  observer('paint', (e) => e.forEach((x) => { if (x.name === 'first-contentful-paint') fcp[0] = x.startTime; }));
  observer('largest-contentful-paint', (e) => e.forEach((x) => { lcp[0] = x.startTime; }));
  observer('layout-shift', (e) => (e as unknown as { startTime: number; value: number; hadRecentInput: boolean }[]).forEach((x) => { if (!x.hadRecentInput) decalages.push({ startTime: x.startTime, value: x.value }); }));
  observer('event', (e) => (e as unknown as { interactionId: number; duration: number }[]).forEach((x) => { if (x.interactionId) interactions.set(x.interactionId, Math.max(x.duration, interactions.get(x.interactionId) ?? 0)); }), { durationThreshold: 40 });
  const navigation = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? 'navigate';
  let fait = false;
  const terminer = () => {
    if (fait) return; fait = true;
    const valeurs: [NomIndicateur, number | undefined][] = [['FCP', fcp[0]], ['LCP', lcp[0]], ['CLS', pireGroupeCls(decalages)], ['INP', interactions.size ? valeurInp([...interactions.values()]) : undefined]];
    const indicateurs = valeurs.filter((v): v is [NomIndicateur, number] => v[1] !== undefined)
      .map(([name, value]) => ({ name, value, delta: value, rating: noter(name, value), id: identifiant(), navigationType: navigation }));
    if (indicateurs.length) rapporter(indicateurs);
  };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') terminer(); });
  addEventListener('pagehide', terminer);
}
