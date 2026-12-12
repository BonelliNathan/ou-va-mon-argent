// Courbes de la page Retraites : cotisants par retraité (COR), pension relative (COR) et bourse sur longue période (Shiller).
// SVG en viewBox (s'adapte à la largeur, rien ne déborde à 360 px). Un curseur natif choisit l'année lue : clavier,
// toucher et lecteur d'écran fonctionnent sans survol. Chaque courbe a son tableau de données (ChartFrame).
import { useId, useState, type ReactNode } from 'react';
import { frNum } from '../lib/format';
import { anneeDecimale } from '../lib/retraites';
import { ChartFrame, type ChartTable } from '../ui';
import data from '../data/retraites.json';

const NB = '\u00a0';
const L = 320, H = 204, M = { g: 48, d: 18, h: 22, b: 24 };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « 2000-08 » → « août 2000 ». */
export const moisAnnee = (aaaamm: string) => { const [a, m] = aaaamm.split('-'); return MOIS[Number(m) - 1] + ' ' + a; };

export type Point = { x: number; y: number; projete?: boolean };
export type Serie = { points: Point[]; classe: string };
type Zone = { x1: number; x2: number; repere: string };

/** Graduations « rondes » (1, 2, 5 × 10^k) entre min et max. */
function graduations(min: number, max: number, log: boolean): number[] {
  const out: number[] = [];
  if (log) {
    for (let k = Math.floor(Math.log10(min)); k <= Math.ceil(Math.log10(max)); k++)
      for (const f of [1, 2, 5]) { const v = f * 10 ** k; if (v >= min && v <= max) out.push(v); }
    return out;
  }
  const brut = (max - min) / 4, p = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 5, 10].map((f) => f * p).find((s) => s >= brut) ?? brut;
  for (let v = Math.ceil(min / pas) * pas; v <= max + 1e-9; v += pas) out.push(Number(v.toFixed(6)));
  return out;
}

/** Picto de légende : vrai trait horizontal SVG, plein ou pointillé, de la couleur exacte de la courbe. */
export function TraitLegende({ serie = 's1', pointille = false, wrap = false, children }: {
  serie?: 's1' | 's2' | 's3'; pointille?: boolean; wrap?: boolean; children: ReactNode;
}) {
  const cls = 'ret-leg-item' + (serie !== 's1' ? ' ret-leg-item--' + serie : '') + (wrap ? ' ret-leg-item--wrap' : '');
  return (
    <span className={cls}>
      <svg className="ret-leg-svg" width={24} height={6} viewBox="0 0 24 6" aria-hidden="true" focusable="false">
        <line x1={0} y1={3} x2={24} y2={3} strokeWidth={2.5} strokeDasharray={pointille ? '5 3' : undefined} />
      </svg>
      <span>{children}</span>
    </span>
  );
}

/** Courbe générique : une ou plusieurs séries, partie projetée en pointillés, zones repérées, année sélectionnée. */
export function Courbe({ series, log = false, yMin, yMax, fmtY, zones = [], sel, pasX = 10 }: {
  series: Serie[]; log?: boolean; yMin?: number; yMax?: number; fmtY: (v: number) => string; zones?: Zone[]; sel?: number; pasX?: number;
}) {
  const tous = series.flatMap((s) => s.points);
  const x0 = Math.min(...tous.map((p) => p.x)), x1 = Math.max(...tous.map((p) => p.x));
  const lo = yMin ?? Math.min(...tous.map((p) => p.y)), hi = yMax ?? Math.max(...tous.map((p) => p.y));
  const f = (v: number) => (log ? Math.log10(v) : v);
  const X = (x: number) => M.g + ((x - x0) / (x1 - x0 || 1)) * (L - M.g - M.d);
  const Y = (y: number) => H - M.b - ((f(y) - f(lo)) / (f(hi) - f(lo) || 1)) * (H - M.h - M.b);
  const chemin = (pts: Point[]) => pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
  const annees: number[] = [];
  for (let a = Math.ceil(x0 / pasX) * pasX; a <= x1; a += pasX) annees.push(a);
  return (
    <svg className="ret-courbe" viewBox={'0 0 ' + L + ' ' + H} aria-hidden="true" focusable="false">
      {graduations(lo, hi, log).map((v) => (
        <g key={v}><line className="ret-courbe__grille" x1={M.g} x2={L - M.d} y1={Y(v)} y2={Y(v)} /><text className="ret-courbe__axe" x={M.g - 4} y={Y(v) + 4} textAnchor="end">{fmtY(v)}</text></g>
      ))}
      {annees.map((a) => <text key={a} className="ret-courbe__axe" x={X(a)} y={H - 6} textAnchor="middle">{a}</text>)}
      {zones.map((z, i) => (
        <g key={z.repere}>
          <rect className="ret-courbe__zone" x={X(z.x1)} width={Math.max(X(z.x2) - X(z.x1), 2)} y={M.h} height={H - M.h - M.b} />
          <circle className="ret-courbe__repere" cx={X(z.x1) + (i === 3 ? 6 : 0)} cy={10} r={7} />
          <text className="ret-courbe__repere-txt" x={X(z.x1) + (i === 3 ? 6 : 0)} y={14} textAnchor="middle">{z.repere}</text>
        </g>
      ))}
      {series.map((s) => {
        const obs = s.points.filter((p) => !p.projete);
        const proj = s.points.filter((p, i) => p.projete || s.points[i + 1]?.projete);
        return <g key={s.classe} className={s.classe}><path className="ret-courbe__ligne" d={chemin(obs)} />{proj.length > 1 && <path className="ret-courbe__ligne ret-courbe__ligne--projete" d={chemin(proj)} />}</g>;
      })}
      {sel != null && <line className="ret-courbe__sel" x1={X(sel)} x2={X(sel)} y1={M.h} y2={H - M.b} />}
      {sel != null && series.map((s) => { const p = s.points.find((q) => q.x === sel); return p ? <circle key={s.classe} className={'ret-courbe__point ' + s.classe} cx={X(p.x)} cy={Y(p.y)} r={4} /> : null; })}
    </svg>
  );
}

/** Curseur natif pour choisir l'année lue sous une courbe. */
function CurseurAnnee({ min, max, valeur, onChange, children }: { min: number; max: number; valeur: number; onChange: (v: number) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="ret-curseur">
      <label htmlFor={id}>Choisir une année : <strong className="tnum">{valeur}</strong></label>
      <input id={id} type="range" min={min} max={max} step={1} value={valeur} onChange={(e) => onChange(Number(e.target.value))} />
      <p className="ret-curseur__lecture tnum" aria-live="polite">{children}</p>
    </div>
  );
}

const ratio = data.ratio_cotisants_retraites, pension = data.pension_relative;

/** Bloc 3 : cotisants par retraité et pension moyenne rapportée au revenu d'activité, observé puis projeté. */
export function CourbesCotisants() {
  const serie = ratio.serie;
  const [annee, setAnnee] = useState(ratio.annee);
  const ligne = serie.find((s) => s.annee === annee)!;
  const pens = pension.serie.find((s) => s.annee === annee);
  const ptsRatio: Point[] = serie.map((s) => ({ x: s.annee, y: s.ratio, projete: !s.observe }));
  const ptsPension: Point[] = pension.serie.map((s) => ({ x: s.annee, y: s.pct, projete: !s.observe }));
  const legende = (serie: 's1' | 's2') => (
    <>
      <TraitLegende serie={serie}>observé</TraitLegende>
      <TraitLegende serie={serie} pointille>projeté (scénario de référence du COR)</TraitLegende>
    </>
  );
  const table = (titre: string, rows: (string | number)[][], tete: string[]): ChartTable => ({ caption: titre, head: tete, rows, libellesCourts: true });
  return (
    <>
      <h3 className="ret-sous-titre">Cotisants pour un retraité</h3>
      <ChartFrame label={'Nombre de cotisants pour un retraité, de ' + serie[0].annee + ' à ' + serie.at(-1)!.annee} legend={legende('s1')}
        table={table('Cotisants et retraités par année (millions)', serie.map((s) => [s.annee, frNum(s.cotisants_millions, 1), frNum(s.retraites_millions, 1), frNum(s.ratio, 2)]), ['Année', 'Cotisants', 'Retraités', 'Cotisants par retraité'])}>
        <Courbe series={[{ points: ptsRatio, classe: 'ret-serie-1' }]} yMin={1} fmtY={(v) => frNum(v, 1)} sel={annee} />
      </ChartFrame>
      <CurseurAnnee min={serie[0].annee} max={serie.at(-1)!.annee} valeur={annee} onChange={setAnnee}>
        En {annee}{ligne.observe ? '' : ' (projection)'} : {frNum(ligne.cotisants_millions, 1)} millions de cotisants pour {frNum(ligne.retraites_millions, 1)} millions de retraités, soit {frNum(ligne.ratio, 2)} cotisant par retraité.
        {pens && <> Pension moyenne : {frNum(pens.pct, 1)}{NB}% du revenu d’activité moyen.</>}
      </CurseurAnnee>
      <h3 className="ret-sous-titre">Pension moyenne, en part du revenu d’activité moyen</h3>
      <ChartFrame label={'Pension moyenne rapportée au revenu d’activité moyen, de ' + pension.serie[0].annee + ' à ' + pension.serie.at(-1)!.annee} legend={legende('s2')}
        table={table('Pension moyenne en % du revenu d’activité moyen', pension.serie.map((s) => [s.annee, frNum(s.pct, 1)]), ['Année', 'Pension / revenu (%)'])}>
        <Courbe series={[{ points: ptsPension, classe: 'ret-serie-2' }]} fmtY={(v) => frNum(v, 0) + NB + '%'} sel={pens ? annee : undefined} />
      </ChartFrame>
    </>
  );
}

const bourse = data.bourse, courbe = bourse.courbe_base_100;

/** Bloc 5 : indice réel S&P 500 dividendes réinvestis, base 100, avec les krachs repérés. */
export function CourbeBourse() {
  const x0 = anneeDecimale(courbe.debut);
  const pts: Point[] = courbe.indice_reel_base_100.map((y, i) => ({ x: x0 + i / 12, y }));
  const a0 = Number(courbe.debut.slice(0, 4)), a1 = Number(courbe.fin.slice(0, 4));
  const [annee, setAnnee] = useState(a1);
  const idx = Math.min(pts.length - 1, (annee - a0) * 12);
  const zones = bourse.krachs.map((k, i) => ({ x1: anneeDecimale(k.pic), x2: anneeDecimale(k.creux), repere: String(i + 1) }));
  const legende = (
    <>
      <TraitLegende serie="s1" wrap>indice réel, base 100 en {moisAnnee(courbe.debut)} (échelle logarithmique : un même écart vertical = une même variation en %)</TraitLegende>
      <span className="ret-leg-item"><span className="ret-leg-swatch" aria-hidden="true" /><span>krach, du sommet au creux</span></span>
    </>
  );
  return (
    <>
      <ChartFrame label={'Bourse américaine en termes réels, de ' + a0 + ' à ' + a1} legend={legende}
        table={{ caption: 'Indice réel, base 100, en janvier de chaque année', head: ['Année', 'Indice'], libellesCourts: true,
          rows: pts.filter((_, i) => i % 12 === 0).map((p) => [Math.round(p.x), frNum(p.y, 0)]) }}>
        <Courbe series={[{ points: pts, classe: 'ret-serie-1' }]} log fmtY={(v) => frNum(v, 0)} zones={zones} sel={pts[idx].x} />
      </ChartFrame>
      <CurseurAnnee min={a0} max={a1} valeur={annee} onChange={setAnnee}>
        En janvier {annee}{idx === pts.length - 1 && annee === a1 ? ' (dernier point : ' + moisAnnee(courbe.fin) + ')' : ''} : {frNum(pts[idx].y, 0)} pour 100 placés en {moisAnnee(courbe.debut)}, après inflation.
      </CurseurAnnee>
      <ol className="ret-krachs">
        {bourse.krachs.map((k) => (
          <li key={k.pic}><strong>{k.nom}</strong> : {frNum(k.baisse_pct, 1)}{NB}% en termes réels (moyennes mensuelles), de {moisAnnee(k.pic)} à {moisAnnee(k.creux)} ; sommet retrouvé en {moisAnnee(k.retour_au_pic)}.</li>
        ))}
      </ol>
    </>
  );
}
