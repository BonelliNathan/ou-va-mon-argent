// Composants du design system « Où va mon argent ». Voir docs/DESIGN-SYSTEM.md.
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AlertTriangle, Info, SearchX, X } from 'lucide-react';
import { frNum } from '../lib/format';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------- Mouvement ---------- */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Apparition au scroll (fade + translation). Neutralisée si prefers-reduced-motion. */
export function Reveal({ children, delay = 0, className, style, as = "div" }: { children: ReactNode; delay?: number; className?: string; style?: React.CSSProperties; as?: "div" | "section" | "li" }) {
  const reduce = useReducedMotion();
  const C = motion[as];
  if (reduce) return <C className={className} style={style}>{children}</C>;
  return (
    <C
      className={className}
      style={style}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
    >
      {children}
    </C>
  );
}

/* ---------- Card ---------- */
type CardProps = { kicker?: string; title?: ReactNode; desc?: ReactNode; actions?: ReactNode; children?: ReactNode; id?: string; className?: string; delay?: number };
export function Card({ kicker, title, desc, actions, children, id, className, delay = 0 }: CardProps) {
  const reduce = useReducedMotion();
  const props = reduce
    ? {}
    : { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '0px 0px -40px 0px' }, transition: { duration: 0.55, delay, ease: EASE_OUT } };
  return (
    <motion.section id={id} className={cx('ui-card', className)} {...props}>
      {(title || kicker || actions) && (
        <header className="ui-card__head">
          <div>
            {kicker && <div className="ui-card__kicker">{kicker}</div>}
            {title && <h2 className="ui-card__title">{title}</h2>}
            {desc && <p className="ui-card__desc">{desc}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/* ---------- Metric (compteur animé) ---------- */
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const txt = useTransform(mv, (v) => frNum(v, decimals));
  useEffect(() => {
    if (!inView) return;
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: 1.1, ease: EASE_OUT });
    return () => c.stop();
  }, [inView, value, reduce, mv]);
  return <motion.span ref={ref} className="tnum">{txt}</motion.span>;
}

type MetricProps = { label: string; value: number | null | undefined; unit?: string; decimals?: number; hint?: ReactNode; color?: string; delay?: number };
export function Metric({ label, value, unit, decimals = 0, hint, color, delay = 0 }: MetricProps) {
  return (
    <Reveal className="ui-metric" delay={delay} style={color ? ({ ['--metric-color' as string]: color } as React.CSSProperties) : undefined}>
      <div className="ui-metric__label">{label}</div>
      <div className="ui-metric__value">
        {value == null ? '—' : <CountUp value={value} decimals={decimals} />}
        {unit && <span className="ui-metric__unit">{unit}</span>}
      </div>
      {hint && <div className="ui-metric__hint">{hint}</div>}
    </Reveal>
  );
}
export function Metrics({ children }: { children: ReactNode }) {
  return <div className="ui-metrics">{children}</div>;
}

/* ---------- Chart wrapper ---------- */
export function ChartFrame({ height, children, label, legend }: { height: number; children: ReactNode; label: string; legend?: ReactNode }) {
  return (
    <figure className="ui-chart" style={{ margin: 0 }}>
      <div style={{ width: "100%", height }} role="group" aria-label={label}>
        {children}
      </div>
      {legend && <figcaption className="ui-chart__legend">{legend}</figcaption>}
    </figure>
  );
}

/* ---------- Tabs / segmented ---------- */
type TabItem<T extends string> = { value: T; label: string; icon?: ReactNode };
export function Tabs<T extends string>({ items, value, onChange, label, variant, role = 'tablist', dataAttr }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string; variant?: 'brand'; role?: 'tablist' | 'group'; dataAttr?: string }) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <div className={cx('ui-tabs', variant === 'brand' && 'ui-tabs--brand')} role={role} aria-label={label}>
      {items.map((it) => {
        const on = it.value === value;
        const a11y = role === 'tablist' ? { role: 'tab', 'aria-selected': on } : { 'aria-pressed': on };
        const extra = dataAttr ? { [dataAttr]: it.value } : {};
        return (
          <button key={it.value} type="button" className="ui-tab" onClick={() => onChange(it.value)} {...a11y} {...extra}>
            {on && <motion.span layoutId={`pill-${id}`} className="ui-tab__pill" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="ui-tab__label">{it.icon}{it.label}</span>
          </button>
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
export function Field({ label, children, grow }: { label: string; children: ReactNode; grow?: boolean }) {
  return (
    <label className={cx('ui-field', grow && 'ui-field--grow')}>
      <span className="ui-field__label">{label}</span>
      {children}
    </label>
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
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ui-sheet"
          role="dialog"
          aria-label={label}
          initial={reduce ? false : { y: '110%' }}
          animate={{ y: 0 }}
          exit={reduce ? { opacity: 0 } : { y: '110%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        >
          <button type="button" className="ui-sheet__close" onClick={onClose} aria-label="Fermer l’explication"><X aria-hidden /></button>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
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
