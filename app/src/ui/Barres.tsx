// Graphe en barres horizontales fait maison (remplace Recharts) : HTML + CSS, sans mesure en JavaScript.
// Libellés en vrai texte (retour à la ligne, zoom 400 %), barres = boutons (Tab, Entrée), info-bulle au survol et au
// focus (Échap la ferme), valeurs négatives depuis une ligne zéro. Données équivalentes : tableau de ChartFrame.
import { useId, useState, type CSSProperties, type ReactNode } from 'react';

/** Couleurs des graphes : variables CSS (le thème clair / sombre s'applique sans relire les tokens en JavaScript). */
export const COULEURS = {
  series: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `var(--chart-${i})`),
  brand: 'var(--c-brand)',
  accent: 'var(--c-accent)',
  muted: 'var(--chart-muted)',
};

export type Barre = {
  cle: string;
  libelle: string;
  valeur: number;
  /** Texte en bout de barre (ex. « 3 339 », « 72 % »). */
  etiquette: string;
  /** Couleur CSS (variable de token de préférence : var(--c-brand)…). */
  couleur: string;
  /** Opacité propre (barres de contexte). */
  opacite?: number;
  /** Nom accessible du bouton. */
  aria: string;
};

type Props = {
  barres: Barre[];
  /** Graduations de l'axe (valeurs) ; la première et la dernière fixent l'échelle. */
  graduations: number[];
  format: (v: number) => string;
  /** Barre sélectionnée (les autres sont atténuées). */
  sel?: string | null;
  onActiver: (cle: string) => void;
  /** Contenu de l'info-bulle (souris et clavier) ; absent = pas d'info-bulle (mobile). */
  info?: (cle: string) => ReactNode;
  reference?: number;
  /** Largeur de la colonne des libellés et nombre de lignes avant « … ». */
  largeurLibelle: string;
  lignes?: number;
  /** Place réservée à droite pour l'étiquette de la plus longue barre (ex. « 4.6em »). */
  reserve?: string;
};

/** Graduations « rondes » (1, 2, 2,5, 5 × 10^n) couvrant [min, max], environ `n` intervalles. */
export function graduations(min: number, max: number, n = 4): number[] {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  if (hi === lo) return [0, 1];
  const brut = (hi - lo) / n;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= brut) ?? 10 * p;
  const debut = Math.floor(lo / pas) * pas;
  const fin = Math.ceil(hi / pas) * pas;
  const out: number[] = [];
  for (let v = debut; v <= fin + pas / 1e6; v += pas) out.push(Math.round(v / pas) * pas);
  return out;
}

export function Barres({ barres, graduations: g, format, sel, onActiver, info, reference, largeurLibelle, lignes = 2, reserve = '3.6em' }: Props) {
  const id = useId();
  const [survol, setSurvol] = useState<string | null>(null);
  const min = g[0];
  const max = g[g.length - 1];
  const pos = (v: number) => ((v - min) / (max - min)) * 100;
  const zero = pos(0);
  return (
    <div className="ui-barres" style={{ '--lib-w': largeurLibelle, '--lignes': lignes, '--reserve': reserve } as CSSProperties} onMouseLeave={() => setSurvol(null)}>
      <div className="ui-barres__fond" aria-hidden="true" style={{ gridRow: `1 / span ${barres.length}` }}>
        <div className="ui-barres__zone">
          {g.map((v) => <span key={v} className={`ui-barres__grille${v === 0 && min < 0 ? ' is-zero' : ''}`} style={{ left: `${pos(v)}%` }} />)}
          {reference != null && <span className="ui-barres__ref" style={{ left: `${pos(reference)}%` }} />}
        </div>
      </div>
      {barres.map((b, i) => {
        const a = Math.min(zero, pos(b.valeur));
        const l = Math.abs(pos(b.valeur) - zero);
        const neg = b.valeur < 0;
        const ouvert = info && survol === b.cle;
        // Info-bulle sous la ligne, au bout de la barre (vers la droite si la barre est courte, vers la gauche sinon).
        const fin = Math.max(zero, pos(b.valeur));
        return (
          <div key={b.cle} style={{ gridRow: i + 1 }} className={`ui-barres__ligne${sel && sel !== b.cle ? ' is-attenue' : ''}${ouvert ? ' is-survol' : ''}`} onMouseEnter={() => info && setSurvol(b.cle)}>
            <div className="ui-barres__lib" aria-hidden="true" title={b.libelle}><span>{b.libelle}</span></div>
            <div className="ui-barres__piste">
              <div className="ui-barres__zone">
                <button
                  type="button"
                  className="ui-barres__btn"
                  aria-label={b.aria}
                  aria-describedby={ouvert ? `${id}-info` : undefined}
                  onClick={() => onActiver(b.cle)}
                  onFocus={() => info && setSurvol(b.cle)}
                  onBlur={() => setSurvol((s) => (s === b.cle ? null : s))}
                  onKeyDown={(e) => { if (e.key === 'Escape') setSurvol(null); }}
                >
                  <span className={`ui-barres__trait${neg ? ' is-neg' : ''}`} style={{ left: `${a}%`, width: `max(${l}%, 2px)`, background: b.couleur, opacity: b.opacite }} />
                </button>
                <span className="ui-barres__val" aria-hidden="true" style={{ left: `${Math.max(zero, pos(b.valeur))}%` }}>{b.etiquette}</span>
                {ouvert && (
                  <div className="ui-barres__info ui-tooltip" id={`${id}-info`} role="tooltip" style={fin < 50 ? { left: `${fin}%` } : { right: `${100 - fin}%` }}>
                    {info(b.cle)}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div className="ui-barres__axe" aria-hidden="true" style={{ gridRow: barres.length + 1 }}>
        <div className="ui-barres__zone">
          {g.map((v, i) => <span key={v} className={i === 0 ? 'is-debut' : i === g.length - 1 ? 'is-fin' : undefined} style={{ left: `${pos(v)}%` }}>{format(v)}</span>)}
        </div>
      </div>
    </div>
  );
}
