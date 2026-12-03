import type { Mode } from '../lib/types';

type Props = { mode: Mode; onChange: (m: Mode) => void };

export function ModeToggle({ mode, onChange }: Props) {
  return (
    <div className="mode-toggle" role="group" aria-label="Mode d'affichage">
      <button type="button" className={mode === 'simple' ? 'on' : ''} onClick={() => onChange('simple')}>
        Simple
      </button>
      <button type="button" className={mode === 'detaille' ? 'on' : ''} onClick={() => onChange('detaille')}>
        Détaillé
      </button>
    </div>
  );
}
