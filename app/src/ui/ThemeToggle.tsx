// Bascule clair / sombre (en-tête) : icône lune (passer en sombre) ou soleil (passer en clair).
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from './theme-mode';

export function ThemeToggle({ mode, onToggle }: { mode: ThemeMode; onToggle: () => void }) {
  const dark = mode === 'dark';
  const label = dark ? 'Passer en thème clair' : 'Passer en thème sombre';
  return (
    <button type="button" className="ui-theme-toggle" onClick={onToggle} aria-label={label} title={label} data-theme-toggle={mode}>
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </button>
  );
}
