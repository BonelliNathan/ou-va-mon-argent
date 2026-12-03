import { useState } from 'react';
import { ModeToggle } from './components/ModeToggle';
import { SimpleView } from './components/SimpleView';
import { DetailedView } from './components/DetailedView';
import { MarchesView } from './components/MarchesView';
import { useAide } from './hooks/useAide';
import { useMarches } from './hooks/useMarches';
import { PrixUnitairesView } from './components/PrixUnitairesView';
import { usePrixUnitaires } from './hooks/usePrixUnitaires';
import type { Mode, Sujet } from './lib/types';
import './App.css';

export default function App() {
  const { data, error, loading } = useAide();
  const { data: marches, error: errM } = useMarches();
  const { data: prix, error: errP } = usePrixUnitaires();
  const [mode, setMode] = useState<Mode>('simple');
  const [sujet, setSujet] = useState<Sujet>('aide');

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Où va l’argent public — aides à l’étranger</h1>
          <p className="sub">
            Mode simple pour comprendre vite · mode détaillé pour vérifier les sources. Aucun chiffre inventé.
          </p>
        </div>
        <div>
          <select aria-label="Sujet" value={sujet} onChange={(e) => setSujet(e.target.value as Sujet)}>
            <option value="aide">Aides à l’étranger</option>
            <option value="marches">Marchés publics — offre unique</option>
            <option value="prix">Prix unitaires (mobilier)</option>
          </select>
          <ModeToggle mode={mode} onChange={setMode} />
        </div>
      </header>

      {sujet === 'aide' && loading && <p className="panel">Chargement des données…</p>}
      {sujet === 'aide' && error && <p className="panel error">Impossible de charger aide-app.json ({error}).</p>}
      {sujet === 'marches' && errM && <p className="panel error">Impossible de charger offre-unique.json ({errM}).</p>}
      {sujet === 'prix' && errP && <p className="panel error">Impossible de charger prix-unitaires.json ({errP}).</p>}
      {sujet === 'prix' && prix && <PrixUnitairesView data={prix} mode={mode} />}
      {sujet === 'marches' && marches && <MarchesView data={marches} mode={mode} />}
      {sujet === 'aide' && data && (mode === 'simple' ? <SimpleView data={data} /> : <DetailedView data={data} />)}

      <footer>
        Données OCDE DAC2A (M USD) + notes hors APD documentées. Projet local — pas de push public depuis cet agent.
      </footer>
    </div>
  );
}
