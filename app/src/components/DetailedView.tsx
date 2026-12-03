import { useMemo, useState } from 'react';
import type { AideApp } from '../lib/types';
import { frNum } from '../lib/format';

type Props = { data: AideApp };

export function DetailedView({ data }: Props) {
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('toutes');

  const regions = useMemo(() => {
    const s = new Set(data.pays.map((p) => p.region || 'Autre'));
    return ['toutes', ...[...s].sort((a, b) => a.localeCompare(b, 'fr'))];
  }, [data.pays]);

  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return data.pays.filter((p) => {
      if (region !== 'toutes' && p.region !== region) return false;
      if (!qq) return true;
      return p.nom.toLowerCase().includes(qq) || p.code.toLowerCase().includes(qq);
    });
  }, [data.pays, q, region]);

  const ip = data.guerre.israel_palestine;
  const uk = data.guerre.ukraine;

  return (
    <div className="detail">
      <section className="panel">
        <h2>Table pays — APD nette 2024</h2>
        <p className="lead">
          {data.pays.length} receveurs DAC2A. Unité : {data.meta.unite_pays || 'M USD courants'}. Source : {data.meta.source}
        </p>
        <div className="filters">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filtrer un pays…"
            aria-label="Filtrer un pays"
          />
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Région">
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === 'toutes' ? 'Toutes les régions' : r}
              </option>
            ))}
          </select>
          <span className="muted">{rows.length} lignes</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pays</th>
                <th>Région</th>
                <th>Net 2024</th>
                <th>Dons</th>
                <th>Multi. imputé</th>
                <th>Humanitaire</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.code}>
                  <td>
                    {p.nom} <span className="muted">{p.code}</span>
                  </td>
                  <td>{p.region}</td>
                  <td>{frNum(p.net_2024, 2)}</td>
                  <td>{frNum(p.dons_2024, 2)}</td>
                  <td>{frNum(p.multi_2024, 2)}</td>
                  <td>{frNum(p.huma_2024, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Agrégats régionaux OCDE</h2>
        <table>
          <thead>
            <tr>
              <th>Agrégat</th>
              <th>Net 2024</th>
              <th>Multi. imputé</th>
            </tr>
          </thead>
          <tbody>
            {data.agregats.map((a) => (
              <tr key={a.code}>
                <td>
                  {a.nom} <span className="muted">{a.code}</span>
                </td>
                <td>{frNum(a.net_2024, 2)}</td>
                <td>{frNum(a.multi_2024, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>{data.packs.maghreb.titre}</h2>
        <p className="badge-row">
          <span className="badge ok">{data.packs.maghreb.fiabilite}</span>
          <span className="badge">{data.packs.maghreb.source}</span>
        </p>
        <p>
          Net bilatéral 2024 : <strong>{frNum(data.packs.maghreb.net_bilateral, 2)} M USD</strong> — multilatéral imputé{' '}
          {frNum(data.packs.maghreb.multilateral_impute, 2)}.
        </p>
        <table>
          <thead>
            <tr>
              <th>Pays</th>
              <th>Net</th>
              <th>Multi</th>
              <th>Huma</th>
            </tr>
          </thead>
          <tbody>
            {data.packs.maghreb.pays.map((p) => (
              <tr key={p.code}>
                <td>{p.nom}</td>
                <td>{frNum(p.net_2024, 2)}</td>
                <td>{frNum(p.multi_2024, 2)}</td>
                <td>{frNum(p.huma_2024, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>{uk.titre}</h2>
        <p className="note">{uk.apd_dac2a.note}</p>
        <h3>Estimations hors APD</h3>
        <ul className="cards">
          {uk.hors_apd_estimations.map((e) => (
            <li key={e.libelle}>
              <strong>
                {frNum(e.valeur_basse, 2)} {e.unite}
              </strong>{' '}
              — {e.libelle}
              <div className="muted">
                {e.organisme} · {e.annee} · {e.fiabilite}
              </div>
              <p>
                <em>Compté :</em> {e.ce_qui_est_compte}
              </p>
              <p>
                <em>Pas compté :</em> {e.ce_qui_ne_l_est_pas}
              </p>
              <a href={e.url} target="_blank" rel="noreferrer">
                Source
              </a>
            </li>
          ))}
        </ul>
        <h3>Cascade UE</h3>
        <p>{uk.cascade_ue.note}</p>
        <p>
          Kiel — part UE attribuée à la FR : <strong>{frNum(uk.cascade_ue.kiel_part_ue_attribuee_md_eur, 1)} Md€</strong> ;
          bilatéral + part UE : <strong>{frNum(uk.cascade_ue.kiel_bilateral_plus_part_ue_md_eur, 1)} Md€</strong> (
          {uk.cascade_ue.fiabilite}).
        </p>
        <h3>Manques documentés</h3>
        <ul>
          {uk.manques.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>{ip.titre}</h2>
        <div className="split">
          <div>
            <h3>Israël</h3>
            <p className="badge-row">
              <span className="badge warn">{ip.israel.statut}</span>
              <span className="badge ok">{ip.israel.fiabilite}</span>
            </p>
            <p>{ip.israel.preuve}</p>
            <p className="note">{ip.israel.ne_pas_conclure}</p>
          </div>
          <div>
            <h3>{ip.territoires_palestiniens.nom}</h3>
            <p className="badge-row">
              <span className="badge ok">{ip.territoires_palestiniens.fiabilite}</span>
            </p>
            <p>
              Net 2024 : {frNum(ip.territoires_palestiniens.net['2024'], 2)} M USD — humanitaire{' '}
              {frNum(ip.territoires_palestiniens.humanitaire['2024'], 2)}.
            </p>
            <p className="note">{ip.territoires_palestiniens.note}</p>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Connecteurs & fichiers</h2>
        <ul>
          <li>
            Données UI : <code>app/public/aide-app.json</code> (généré depuis <code>data/</code>)
          </li>
          <li>
            Complet : <code>data/aide-par-pays.json</code> · guerre : <code>data/aide-guerre-et-geopolitique.json</code>
          </li>
          <li>
            Build historique : <code>python3 tools/build_aides.py</code> (extractions <code>data/raw/dac2a_*.csv</code>)
          </li>
          <li>
            Catalogue : <code>SOURCES.md</code> / <code>sources.json</code>
          </li>
        </ul>
      </section>
    </div>
  );
}
