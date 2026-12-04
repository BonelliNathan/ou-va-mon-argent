// Cartes par ligne (mobile) : remplace un tableau large sous 640 px. Masqué au-dessus (voir components.css).
import { useState, type ReactNode } from 'react';

export type CardField = { label: string; value: ReactNode; full?: boolean };
export type RowCard = { key: string; title: ReactNode; sub?: ReactNode; highlight?: { label: string; value: ReactNode }; fields: CardField[] };

export function RowCards({ items, label, tall, pageSize = 20 }: { items: RowCard[]; label: string; tall?: boolean; pageSize?: number }) {
  const [limit, setLimit] = useState(pageSize);
  const shown = tall ? items.slice(0, limit) : items;
  return (
    <>
    <ul className={`ui-rowcards${tall ? " ui-rowcards--tall" : ""}`} aria-label={label}>
      {shown.map((c) => (
        <li key={c.key} className="ui-rowcard">
          <div className="ui-rowcard__head">
            <div className="ui-rowcard__title">
              {c.title}
              {c.sub && <span className="ui-code">{c.sub}</span>}
            </div>
            {c.highlight && (
              <div className="ui-rowcard__key">
                <span className="ui-rowcard__key-value tnum">{c.highlight.value}</span>
                <span className="ui-rowcard__key-label">{c.highlight.label}</span>
              </div>
            )}
          </div>
          <dl className="ui-rowcard__fields">
            {c.fields.map((f) => (
              <div key={f.label} className={f.full ? 'is-full' : undefined}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
    {tall && items.length > limit && (
      <div className="ui-rowcards ui-more">
        <button type="button" className="ui-btn ui-btn--secondary" onClick={() => setLimit((l) => l + pageSize * 2)}>
          Afficher plus ({items.length - limit} restantes)
        </button>
      </div>
    )}
    </>
  );
}
