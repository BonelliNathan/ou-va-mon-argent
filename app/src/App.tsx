import { useState } from 'react';
import { ModeToggle } from './components/ModeToggle';
import { SimpleView } from './components/SimpleView';
import { DetailedView } from './components/DetailedView';
import { useAide } from './hooks/useAide';
import type { Mode } from './lib/types';
import './App.css';

export default function App() {
  const { data, error, loading } = useAide();
  const [mode, setMode] = useState<Mode>('simple');

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Où va l’argent public — aides à l’étranger</h1>
          <p className="sub">
            Mode simple pour comprendre vite · mode détaillé pour vérifier les sources. Aucun chiffre inventé.
          </p>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </header>

      {loading && <p className="panel">Chargement des données…</p>}
      {error && <p className="panel error">Impossible de charger aide-app.json ({error}).</p>}
      {data && (mode === 'simple' ? <SimpleView data={data} /> : <DetailedView data={data} />)}

      <footer>
        Données OCDE DAC2A (M USD) + notes hors APD documentées. Projet local — pas de push public depuis cet agent.
      </footer>
    </div>
  );
}
