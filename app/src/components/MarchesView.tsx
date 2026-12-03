import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Acheteur, Marches, Mode } from '../lib/types';
import { frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';

const label = (a: Acheteur) => a.nom || `SIRET ${a.id}`;

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Acheteur }[] }) {
  if (!active || !payload?.[0]) return null;
  const a = payload[0].payload;
  return (
    <div className="chart-tip">
      <strong>{label(a)}</strong>
      <div>{frNum(a.taux, 1)} % d’offre unique ({a.unique} marchés sur {a.connus} à nombre d’offres connu)</div>
      {a.taux_hors_spmc != null && <p>Hors marchés sans mise en concurrence : {frNum(a.taux_hors_spmc, 1)} %</p>}
      {a.procedure && <p>Procédure dominante : {a.procedure}</p>}
      {a.cpv.length > 0 && <p>Secteurs (CPV, division) des offres uniques : {a.cpv.join(', ')}</p>}
      <em>Un taux élevé n’est pas une preuve d’irrégularité.</em>
    </div>
  );
}

function Simple({ data }: { data: Marches }) {
  const narrow = useNarrow();
  const [min, setMin] = useState(200);
  const [robuste, setRobuste] = useState(false);
  const rows = useMemo(
    () =>
      (robuste
        ? data.acheteurs.filter((a) => (a.n_robuste || 0) >= Math.max(20, min / 10) && a.taux_robuste != null && !a.centrale).map((a) => ({ ...a, taux: a.taux_robuste as number }))
        : data.acheteurs.filter((a) => a.connus >= min)
      ).sort((a, b) => b.taux - a.taux).slice(0, narrow ? 12 : 20),
    [data, min, narrow, robuste],
  );
  return (
    <div className="simple">
      <section className="panel">
        <h2>Quels acheteurs publics reçoivent le plus souvent une seule offre ? ({data.meta.annee})</h2>
        <p>
          Au national : <strong>{frNum(data.reference.taux_national_pct, 1)} %</strong> des marchés (à nombre d’offres connu) n’ont qu’une offre ;{' '}
          <strong>{frNum(data.reference.taux_national_hors_spmc_pct, 1)} %</strong> hors marchés passés sans mise en concurrence.
        </p>
        <label>
          <input type="checkbox" checked={robuste} onChange={(e) => setRobuste(e.target.checked)} /> Indicateur robuste (marchés ≥ 40 000 €, hors sans-concurrence, hors marchés subséquents d'accords-cadres ; centrales d'achat exclues
          {data.reference.taux_robuste_national_pct != null && <> ; national {frNum(data.reference.taux_robuste_national_pct, 1)} %</>})
        </label>
        <br />
        <label>
          Acheteurs avec au moins{' '}
          <select value={min} onChange={(e) => setMin(Number(e.target.value))}>
            {[50, 100, 200, 500, 1000].map((v) => <option key={v} value={v}>{v} marchés</option>)}
          </select>
        </label>
        <div style={{ height: rows.length * (narrow ? 34 : 30) + 50 }}>
          <ResponsiveContainer>
            <BarChart data={rows} layout="vertical" margin={{ left: narrow ? 0 : 90, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} unit=" %" />
              <YAxis type="category" dataKey={(a: Acheteur) => label(a).slice(0, narrow ? 18 : 34)} width={narrow ? 110 : 230} tick={{ fontSize: narrow ? 10 : 12 }} />
              <Tooltip content={<Tip />} />
              <ReferenceLine x={robuste && data.reference.taux_robuste_national_pct ? data.reference.taux_robuste_national_pct : data.reference.taux_national_pct} stroke="#c8693c" strokeDasharray="4 3" />
              <Bar dataKey="taux" isAnimationActive={false}>
                {rows.map((a) => <Cell key={a.id} fill={a.taux >= 50 ? '#c8693c' : '#2f5d8a'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="note">Ligne orange : moyenne nationale. {data.meta.avertissement}</p>
      </section>
    </div>
  );
}

function Detailed({ data }: { data: Marches }) {
  const [q, setQ] = useState('');
  const [min, setMin] = useState(50);
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return data.acheteurs
      .filter((a) => a.connus >= min && (!qq || label(a).toLowerCase().includes(qq) || a.id.includes(qq)))
      .sort((a, b) => b.taux - a.taux)
      .slice(0, 300);
  }, [data, q, min]);
  return (
    <div className="detail">
      <section className="panel">
        <h2>Offre unique par acheteur ({data.meta.annee}) — {rows.length} lignes (max 300)</h2>
        <p className="note">{data.meta.note} Fiabilité : {data.meta.fiabilite}. Source : {data.meta.source}.</p>
        <input placeholder="Filtrer (nom ou SIRET)" value={q} onChange={(e) => setQ(e.target.value)} />{' '}
        <select value={min} onChange={(e) => setMin(Number(e.target.value))}>
          {[50, 100, 200, 500].map((v) => <option key={v} value={v}>≥ {v} marchés</option>)}
        </select>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Acheteur</th><th>Marchés (offres connues)</th><th>Offre unique</th><th>Taux</th><th>Hors SPMC</th><th>Robuste (≥ 40 k€)</th><th>Procédure dominante</th><th>CPV</th><th>Montant déclaré (plafonds)</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{label(a)} <span className="muted">{a.id}</span></td>
                  <td>{a.connus}</td><td>{a.unique}</td><td>{frNum(a.taux, 1)} %</td>
                  <td>{a.taux_hors_spmc != null ? `${frNum(a.taux_hors_spmc, 1)} %` : '—'}</td>
                  <td>{a.taux_robuste != null ? `${frNum(a.taux_robuste, 1)} % (${a.n_robuste})` : '—'}{a.centrale ? ` · centrale d'achat (${a.centrale})` : ''}</td>
                  <td>{a.procedure || '—'}</td><td>{a.cpv.join(', ') || '—'}</td><td>{frNum(a.montant_eur / 1e6, 1)} M€</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Par procédure</h2>
        <div className="table-wrap"><table><thead><tr><th>Procédure</th><th>Marchés</th><th>Offre unique</th></tr></thead><tbody>
          {data.par_procedure.map((p) => <tr key={p.procedure}><td>{p.procedure}</td><td>{frNum(p.total)}</td><td>{frNum(p.taux_offre_unique_pct, 1)} %</td></tr>)}
        </tbody></table></div>
      </section>
      <section className="panel">
        <h2>Qualité par système de publication</h2>
        <div className="table-wrap"><table><thead><tr><th>Source</th><th>Marchés</th><th>Offres manquantes</th><th>Offre unique</th></tr></thead><tbody>
          {data.par_systeme_source.map((p) => <tr key={p.source}><td>{p.source}</td><td>{frNum(p.total)}</td><td>{frNum(p.offres_manquantes_pct, 1)} %</td><td>{frNum(p.taux_offre_unique_pct, 1)} %</td></tr>)}
        </tbody></table></div>
        <p className="note">Détail et hypothèses : <code>docs/offre-unique-pourquoi.md</code>.</p>
      </section>
    </div>
  );
}

export function MarchesView({ data, mode }: { data: Marches; mode: Mode }) {
  return mode === 'simple' ? <Simple data={data} /> : <Detailed data={data} />;
}
