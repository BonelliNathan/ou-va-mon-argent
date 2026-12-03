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

      {data.ue && (
        <section className="panel">
          <h2>France ↔ Union européenne (2024)</h2>
          <p className="badge-row">
            <span className="badge warn">{data.ue.budget_ue_2024.fiabilite}</span>
          </p>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><td>Prélèvement sur recettes UE (exécuté)</td><td>{frNum(data.ue.budget_ue_2024.psr_ue_execute_md_eur, 1)} Md€</td></tr>
                <tr><td>Ressources propres totales versées</td><td>{frNum(data.ue.budget_ue_2024.ressources_propres_totales_md_eur, 1)} Md€</td></tr>
                <tr><td>Dépenses UE en France (hors NGEU)</td><td>{frNum(data.ue.budget_ue_2024.depenses_ue_en_france_md_eur, 1)} Md€</td></tr>
                <tr><td>Solde net — méthode comptable</td><td>{frNum(data.ue.budget_ue_2024.solde_net_comptable_md_eur, 1)} Md€</td></tr>
                <tr><td>Solde net — méthode Commission</td><td>{frNum(data.ue.budget_ue_2024.solde_net_methode_commission_md_eur, 1)} Md€</td></tr>
                <tr><td>NextGenerationEU reçu</td><td>{frNum(data.ue.budget_ue_2024.ngeu_recus_md_eur, 1)} Md€</td></tr>
                {Object.entries(data.ue.budget_ue_2024.detail_ressources_md_eur).map(([k, v]) => (
                  <tr key={k}><td>dont ressource {k}</td><td>{frNum(v, 1)} Md€</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.ue.serie_psr_ue_jaune_plf_2027 && (
            <p>
              PSR-UE exécuté : {Object.entries(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_execute).map(([y, v]) => `${y} : ${frNum(v / 1000, 1)} Md€`).join(' · ')} ;
              LFI 2026 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_lfi['2026'] / 1000, 1)} Md€ ; PLF 2027 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_lfi['2027_plf'] / 1000, 1)} Md€.
              Solde net 2025 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.solde_net_2025.comptable_md_eur, 1)} Md€ (comptable), {frNum(data.ue.serie_psr_ue_jaune_plf_2027.solde_net_2025.commission_hors_ngeu_md_eur, 1)} Md€ (Commission, hors NGEU).
            </p>
          )}
          <p className="note">{data.ue.budget_ue_2024.pourquoi_partiel}</p>
          <p className="note">{data.ue.apd_via_ue_musd.note}</p>
        </section>
      )}

      {data.ukraine_via_ue && (
        <section className="panel">
          <h2>Ukraine : ce que la France paie via l’Union européenne</h2>
          <p className="note">{data.ukraine_via_ue.avertissement}</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Dispositif</th><th>Nature</th><th>Montant France</th><th>Statut</th></tr></thead>
              <tbody>
                {data.ukraine_via_ue.flux.map((f) => (
                  <tr key={f.id}>
                    <td><a href={f.source} target="_blank" rel="noreferrer">{f.libelle}</a></td>
                    <td>{f.nature}</td>
                    <td>
                      {f.montant_france_md_eur != null
                        ? `${frNum(f.montant_france_md_eur, 1)} Md€`
                        : f.montant_france_meur
                          ? Object.entries(f.montant_france_meur).map(([k, v]) => `${k} : ${frNum(v, 1)} M€`).join(' · ')
                          : 'non chiffré'}
                    </td>
                    <td>{f.statut}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{data.ukraine_via_ue.lecture}</p>
        </section>
      )}

      {data.series_maghreb_afrique && (
        <section className="panel">
          <h2>Maghreb et Afrique, 2015–2024 (APD nette, M USD courants)</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Zone</th>{data.series_maghreb_afrique.meta.annees.map((y) => <th key={y}>{y}</th>)}</tr></thead>
              <tbody>
                <tr><td><strong>Maghreb (5 pays)</strong></td>{data.series_maghreb_afrique.maghreb.total.net.map((v, i) => <td key={i}>{frNum(v, 0)}</td>)}</tr>
                {Object.entries(data.series_maghreb_afrique.maghreb.pays).map(([c, p]) => (
                  <tr key={c}><td>&nbsp;&nbsp;{p.nom}</td>{p.net.map((v, i) => <td key={i}>{frNum(v, 0)}</td>)}</tr>
                ))}
                {Object.entries(data.series_maghreb_afrique.afrique.agregats_ocde).map(([k, v]) => (
                  <tr key={k}><td><strong>{k}</strong></td>{v.net.map((x, i) => <td key={i}>{frNum(x, 0)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul>{data.series_maghreb_afrique.meta.limites.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
      )}

      {data.fep && (
        <section className="panel">
          <h2>Facilité européenne pour la paix (FEP)</h2>
          <p>
            Contribution du ministère des Affaires étrangères :{' '}
            <strong>{frNum(data.fep.contribution_meae_programme_105['2025_meur'], 1)} M€</strong> en 2025 et{' '}
            <strong>{frNum(data.fep.contribution_meae_programme_105['2026_plf_meur'], 1)} M€</strong> en 2026 (PLF). Plafond de la
            facilité : {frNum(data.fep.plafond_fep_md_eur.initial, 1)} → {frNum(data.fep.plafond_fep_md_eur.actuel, 0)} Md€.
          </p>
          <p className="note">{data.fep.contribution_meae_programme_105.perimetre}</p>
          <p className="note">{data.fep.nature}</p>
          <ul>
            {data.fep.sources.map((x) => (
              <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.nom}</a> — <em>{x.citation}</em></li>
            ))}
          </ul>
          <h3>Manques</h3>
          <ul>{data.fep.manques.map((m) => <li key={m}>{m}</li>)}</ul>
        </section>
      )}

      {data.multilaterales && (
        <section className="panel">
          <h2>Organisations multilatérales (APD nette, M USD)</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Organisation</th><th>2020</th><th>2022</th><th>2024</th></tr></thead>
              <tbody>
                {data.multilaterales.map((m) => (
                  <tr key={m.code}>
                    <td>{m.nom} <span className="muted">{m.code}</span></td>
                    <td>{frNum(m.net['2020'], 1)}</td><td>{frNum(m.net['2022'], 1)}</td><td>{frNum(m.net['2024'], 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="panel">
        <h2>Connecteurs & fichiers</h2>
        <ul>
          <li>
            Données UI : <code>app/public/aide-app.json</code> (généré depuis <code>data/</code>)
          </li>
          <li>
            Complet : <code>data/aide-par-pays.json</code> · guerre : <code>data/aide-guerre-et-geopolitique.json</code> · UE/FEP : <code>data/international/</code>
          </li>
          <li>
            Connecteurs : <code>python3 -m connectors oecd_apd</code> · <code>decp_ods</code> · <code>check</code>. Build historique : <code>python3 tools/build_aides.py</code> (extractions <code>data/raw/dac2a_*.csv</code>)
          </li>
          <li>
            Catalogue : <code>SOURCES.md</code> / <code>sources.json</code>
          </li>
        </ul>
      </section>
    </div>
  );
}
