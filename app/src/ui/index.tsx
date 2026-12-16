// Composants du design system « Où va mon argent ». Voir docs/DESIGN-SYSTEM.md.
import { useId, useRef, useState, type ComponentType, type ReactNode, type RefObject } from 'react';
import { AlertTriangle, Info, SearchX, X } from 'lucide-react';
import NumberFlow from '@number-flow/react';
import { createPortal } from 'react-dom';
import { frNum } from '../lib/format';
import { suivreTerme } from '../lib/analytics';
import { TERMES, type Terme as CleTerme } from '../lib/termes';
import type { SourceId } from '../lib/sources';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Conteneur simple (l'ancienne apparition « fondu + glissement au scroll » est supprimée : marqueur de mouvement générique). */
export function Reveal({ children, className, style, as = "div" }: { children: ReactNode; delay?: number; className?: string; style?: React.CSSProperties; as?: "div" | "section" | "li" }) {
  const C = as;
  return <C className={className} style={style}>{children}</C>;
}

/* ---------- Card ---------- */
/** Typographie française : espace insécable avant « ? ! : ; » et après « ». */
export function insecables(t: string): string {
  return t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

type CardProps = { kicker?: string; title?: ReactNode; desc?: ReactNode; actions?: ReactNode; children?: ReactNode; id?: string; className?: string; delay?: number };
export function Card({ kicker, title, desc, actions, children, id, className, delay = 0 }: CardProps) {
  void delay;
  return (
    <section id={id} className={cx('ui-card', className)}>
      {(title || kicker || actions) && (
        <header className="ui-card__head">
          <div>
            {kicker && <div className="ui-card__kicker">{kicker}</div>}
            {title && <h2 className="ui-card__title">{typeof title === 'string' ? insecables(title) : title}</h2>}
            {desc && <p className="ui-card__desc">{desc}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

/* ---------- Metric ---------- */
/** Montant fixe, affiché tel quel dès le HTML pré-rendu (plus de compteur qui part de 0 : pas de saut au chargement). */
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  return <span className="tnum">{frNum(value, decimals)}</span>;
}

type MetricProps = { label: string; value?: number | null; unit?: string; decimals?: number; hint?: ReactNode; color?: string; delay?: number; display?: ReactNode; flow?: boolean; dont?: boolean };
/** Ligne de ticket : libellé ……… montant (pointillés de conduite), précision en dessous. */
export function Metric({ label, value, unit, decimals = 0, hint, display, flow, dont }: MetricProps) {
  return (
    <div className={dont ? 'ui-metric ui-metric--dont' : 'ui-metric'}>
      <div className="ui-metric__row">
        <span className="ui-metric__label">{label}</span>
        <span className="ui-metric__dots" aria-hidden="true" />
        <span className="ui-metric__value">
          {display ?? (value == null ? '—' : flow ? <Num value={value} decimals={decimals} /> : <CountUp value={value} decimals={decimals} />)}
          {unit && <span className="ui-metric__unit">{unit}</span>}
        </span>
      </div>
      {hint && <div className="ui-metric__hint">{hint}</div>}
    </div>
  );
}
/** Montant qui roule chiffre par chiffre quand il change (NumberFlow, coupé sous prefers-reduced-motion). */
export function Num({ value, decimals = 0 }: { value: number; decimals?: number }) {
  // data-valeur : texte lu par le pré-rendu (le contenu de NumberFlow est dans un shadow DOM, avec sa feuille de style).
  return <NumberFlow value={value} locales="fr-FR" format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: 'always' }} className="tnum" data-valeur={frNum(value, decimals)} />;
}

/** Total du ticket : libellé au-dessus, gros montant en Archivo Narrow, précision dessous. Les autres lignes deviennent des « dont ». */
export function MetricPrimary({ label, value, decimals = 0, unit, hint, children }: { label: string; value?: number | null; decimals?: number; unit?: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="ui-metric ui-metric--primary">
      <div className="ui-metric__label">{label}</div>
      <div className="ui-metric__big">
        {children ?? (value == null ? '—' : <Num value={value} decimals={decimals} />)}
        {unit && <span className="ui-metric__unit">{unit}</span>}
      </div>
      {hint && <div className="ui-metric__hint">{hint}</div>}
    </div>
  );
}

/**
 * Souligné « à la main », en rouge tampon. Une seule par page. Dessiné en CSS (image SVG en fond du texte) :
 * présent dès le HTML pré-rendu, ancré au texte, suit le retour à la ligne et le zoom. Tracé animé coupé
 * sous prefers-reduced-motion. Voir .ui-annote dans components.css.
 */
export function Annote({ children }: { children: ReactNode }) {
  return <span className="ui-annote">{children}</span>;
}

/** Le ticket : en-tête centré, lignes, bord inférieur dentelé (découpe du ticket). */
/** sources : sources par défaut des lignes (une ligne ou un groupe peut porter les siennes, data-src) ; leur présence active le partage. estime : lignes estimées par défaut. */
export function Metrics({ children, title = 'Ticket', sub, sources, estime, lien }: { children: ReactNode; title?: string; sub?: string; sources?: SourceId[]; estime?: boolean; lien?: () => string }) {
  // Le ticket « sort de l'imprimante » à l'ouverture : la feuille descend de la fente par à-coups (CSS seul,
  // .ui-imprimante__sortie / .ui-ticket), coupée sous prefers-reduced-motion. Voir « Impression du ticket ».
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="ui-imprimante">
      <div className="ui-imprimante__fente" aria-hidden="true" />
      <div className="ui-imprimante__sortie">
        <div className="ui-ticket" ref={ref} data-src={sources?.join(' ')} data-estime={estime ? 'oui' : 'non'}>
          <div className="ui-ticket__head">
            <div className="ui-ticket__title">{title}</div>
            {sub && <div className="ui-ticket__sub">{sub}</div>}
          </div>
          <div className="ui-metrics">{children}</div>
        </div>
      </div>
      {sources && <PartageBouton cible={ref} lien={lien} />}
    </div>
  );
}

type Panneau = ComponentType<{ ticket: HTMLElement; lien: string; onClose: () => void }>;
/** Bouton « Partager » sous le ticket : le panneau et le dessin de l'image sont chargés au premier clic. */
function PartageBouton({ cible, lien }: { cible: RefObject<HTMLDivElement | null>; lien?: () => string }) {
  const [ouvert, setOuvert] = useState<{ P: Panneau; lien: string } | null>(null);
  const [charge, setCharge] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);
  const ouvrir = () => {
    setCharge(true);
    import('../components/Partage').then((m) => setOuvert({ P: m.default, lien: lien ? lien() : window.location.origin + window.location.pathname }))
      .finally(() => setCharge(false));
  };
  return (
    <div className="ui-partage">
      <button ref={bouton} type="button" className="ui-btn ui-btn--secondary ui-btn--sm ui-partage__btn" onClick={ouvrir} aria-busy={charge || undefined} aria-haspopup="dialog">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5v8.5M4.8 4.7 8 1.5l3.2 3.2M3 8.5v5h10v-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Partager
      </button>
      {ouvert && cible.current && <ouvert.P ticket={cible.current} lien={ouvert.lien} onClose={() => { setOuvert(null); bouton.current?.focus({ preventScroll: true }); }} />}
    </div>
  );
}

/* ---------- Chart wrapper ---------- */
/** `libellesCourts` : la 1re colonne n'impose pas de largeur minimale (dates, codes), pour tenir à 360 px. */
export type ChartTable = { caption: string; head: string[]; rows: (string | number)[][]; libellesCourts?: boolean };
/**
 * Graphique + équivalent textuel (RGAA 1.6) : le graphique est résumé par son nom, et ses données sont
 * disponibles dans un tableau (« Voir les données en tableau »), présent dans le HTML pré-rendu.
 */
export function ChartFrame({ height, children, label, legend, table }: { height?: number; children: ReactNode; label: string; legend?: ReactNode; table?: ChartTable }) {
  return (
    <figure className="ui-chart" style={{ margin: 0 }}>
      {/* Légende au-dessus du graphique (demande de Nathan). */}
      {legend && <figcaption className="ui-chart__legend">{legend}</figcaption>}
      <div style={{ width: "100%", height }} role="group" aria-label={label}>
        {children}
      </div>
      {table && table.rows.length > 0 && (
        <details className="ui-disclosure ui-chart__data">
          <summary>Voir les données en tableau ({table.rows.length} ligne{table.rows.length > 1 ? 's' : ''})</summary>
          <div className="ui-table-wrap" tabIndex={0} role="region" aria-label={table.caption}>
            <table className={table.libellesCourts ? 'ui-table ui-table--compact' : 'ui-table'}>
              <caption>{table.caption}</caption>
              <thead><tr>{table.head.map((h, i) => <th key={i} scope="col" className={i ? 'num' : table.libellesCourts ? 'nowrap' : 'wide'}>{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} className="num">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

/* ---------- Tabs / segmented ---------- */
type TabItem<T extends string> = { value: T; label: string; short?: string; icon?: ReactNode };
/**
 * Sélecteur segmenté. Avec `hrefOf`, chaque élément est un vrai lien (navigation entre pages, `aria-current="page"`) :
 * à placer dans une `<nav>`. Sans `hrefOf`, ce sont des boutons `aria-pressed` dans un `role="group"`.
 */
export function Tabs<T extends string>({ items, value, onChange, label, variant, dataAttr, hrefOf }: { items: TabItem<T>[]; value: T; onChange?: (v: T) => void; label: string; variant?: 'brand'; role?: 'group'; dataAttr?: string; hrefOf?: (v: T) => string }) {
  return (
    <div className={cx('ui-tabs', variant === 'brand' && 'ui-tabs--brand')} role={hrefOf ? undefined : 'group'} aria-label={hrefOf ? undefined : label}>
      {items.map((it) => {
        const on = it.value === value;
        const extra = dataAttr ? { [dataAttr]: it.value } : {};
        const inner = (
          <>
            {on && <span className="ui-tab__pill" />}
            <span className="ui-tab__label">{it.icon}{it.short ? <><span className="ui-tab__long">{it.label}</span><span className="ui-tab__short" aria-hidden="true">{it.short}</span></> : it.label}</span>
          </>
        );
        return hrefOf ? (
          <a key={it.value} className="ui-tab" href={hrefOf(it.value)} aria-current={on ? 'page' : undefined} {...extra}>{inner}</a>
        ) : (
          <button key={it.value} type="button" className="ui-tab" onClick={() => onChange?.(it.value)} aria-pressed={on} {...extra}>{inner}</button>
        );
      })}
    </div>
  );
}

/* ---------- Table ---------- */
export function TableWrap({ children, tall, label }: { children: ReactNode; tall?: boolean; label?: string }) {
  return (
    <div className={cx('ui-table-wrap', tall && 'ui-table-wrap--tall')} tabIndex={0} role="region" aria-label={label || 'Tableau défilant'}>
      {children}
    </div>
  );
}

/* ---------- Filtres ---------- */
export function Field({ label, children, grow, hint, error, id }: { label: string; children: ReactNode; grow?: boolean; hint?: ReactNode; error?: ReactNode; id?: string }) {
  void id;
  return (
    <div className={cx('ui-field', grow && 'ui-field--grow')}>
      <label className="ui-field__wrap">
        <span className="ui-field__label">{insecables(label)}</span>
        {children}
      </label>
      {hint}
      {error}
    </div>
  );
}
export function Switch({ checked, onChange, title, children }: { checked: boolean; onChange: (v: boolean) => void; title: string; children?: ReactNode }) {
  return (
    <label className="ui-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ui-switch__track" aria-hidden="true" />
      <span className="ui-switch__text"><strong>{title}</strong>{children}</span>
    </label>
  );
}

/* ---------- Badge ---------- */
export function Badge({ tone, children }: { tone?: 'ok' | 'warn' | 'danger' | 'info'; children: ReactNode }) {
  return <span className={cx('ui-badge', tone && `ui-badge--${tone}`)}>{children}</span>;
}
/** Associe une fiabilité textuelle à une tonalité de badge. */
export function fiabTone(f?: string): 'ok' | 'warn' | 'danger' | undefined {
  if (!f) return undefined;
  const s = f.toLowerCase();
  if (s.startsWith('vérifié') || s.startsWith('verifie')) return 'ok';
  if (s.includes('non vérifié') || s.includes('partiel') || s.includes('estim')) return 'warn';
  return undefined;
}

/* ---------- Button ---------- */
export function Button({ variant = 'secondary', children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return <button type="button" className={cx('ui-btn', `ui-btn--${variant}`, className)} {...rest}>{children}</button>;
}

/* ---------- Callout ---------- */
export function Callout({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) {
  return (
    <div className={cx('ui-callout', tone === 'warn' && 'ui-callout--warn')} role="note">
      {tone === 'warn' ? <AlertTriangle aria-hidden /> : <Info aria-hidden />}
      <div>{children}</div>
    </div>
  );
}

/* ---------- Sheet (panneau bas, mobile) ---------- */
/** Panneau fixé en bas de l'écran : explication d'un élément touché sans quitter le graphe des yeux. */
export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  // Entrée par le bas en CSS (.ui-sheet), coupée sous prefers-reduced-motion. Rendu dans <body> (portail) :
  // toujours fixé à l'écran, quel que soit le conteneur.
  if (!open) return null;
  return createPortal(
        <div
          className="ui-sheet"
          role="dialog"
          aria-label={label}
        >
          <button type="button" className="ui-sheet__close" onClick={onClose} aria-label="Fermer l’explication"><X aria-hidden /></button>
          {children}
        </div>,
    document.body,
  );
}

/* ---------- État vide ---------- */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ui-empty" role="status">
      <SearchX aria-hidden />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/* ---------- Terme expliqué ----------
   Sigle ou mot technique avec sa définition courte. Au survol, au focus clavier et au toucher (le terme est focusable) ;
   Échap referme (WCAG 1.4.13). Les lecteurs d'écran lisent la définition grâce à aria-describedby. */
export function Terme({ t, children }: { t: CleTerme; children?: ReactNode }) {
  const id = useId();
  const [ferme, setFerme] = useState(false);
  return (
    <span className={cx('ui-terme', ferme && 'is-ferme')} onMouseLeave={() => setFerme(false)} onMouseEnter={() => suivreTerme(t)} onFocus={() => suivreTerme(t)}>
      <abbr tabIndex={0} aria-describedby={id} onBlur={() => setFerme(false)} onClick={() => setFerme(false)}
        onKeyDown={(e) => { if (e.key === 'Escape') setFerme(true); }}
        onFocus={(e) => {
          // Sur mobile la bulle s'affiche en bas de l'écran : si le terme est trop bas, on le remonte pour qu'elle ne le cache pas.
          if (window.innerWidth > 600) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (r.bottom > window.innerHeight - 140) e.currentTarget.scrollIntoView({ block: 'center' });
        }}>{children ?? t}</abbr>
      <span role="tooltip" id={id} className="ui-terme__def">{TERMES[t]}</span>
    </span>
  );
}

/* ---------- Info-bulle libre ----------
   Même comportement que Terme (survol, focus, toucher, Échap), avec un contenu riche (explication + source). */
export function Bulle({ children, contenu, className }: { children: ReactNode; contenu: ReactNode; className?: string }) {
  const id = useId();
  const nomBulle = typeof children === 'string' ? children : 'bulle';
  const [ferme, setFerme] = useState(false);
  return (
    <span className={cx('ui-terme', 'ui-bulle', ferme && 'is-ferme', className)} onMouseLeave={() => setFerme(false)}
      onMouseEnter={() => suivreTerme(nomBulle)} onFocus={() => suivreTerme(nomBulle)}
      onKeyDown={(e) => { if (e.key === 'Escape') setFerme(true); }}>
      <abbr tabIndex={0} aria-describedby={id} onBlur={() => setFerme(false)} onClick={() => setFerme(false)}>{children}</abbr>
      <span role="tooltip" id={id} className="ui-terme__def">{contenu}</span>
    </span>
  );
}
