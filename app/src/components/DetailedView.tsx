import { useEffect, useMemo, useState } from 'react';
import type { AideApp } from '../lib/types';
import { frNum } from '../lib/format';
import { Search } from 'lucide-react';
import { Bulle, Button, Card, EmptyState, Field, Terme } from '../ui';
import { expliqueNet, remboursements, verse } from '../lib/aidePays';
import { RowCards } from '../ui/RowCards';

const TOC: [string, string][] = [
  ['pays', 'Pays'], ['agregats', 'Agrégats'], ['maghreb', 'Maghreb'], ['ukraine', 'Ukraine'], ['israel-palestine', 'Israël / Palestine'],
  ['ue', 'Union européenne'], ['ukraine-ue', 'Ukraine via l’UE'], ['series', 'Séries 2015–2024'], ['fep', 'FEP'], ['multilaterales', 'Multilatérales'], ['fichiers', 'Fichiers'],
];

type Props = { data: AideApp };

/** Section visible (pour surligner le sommaire). */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join(',');
  useEffect(() => {
    const els = key.split(',').map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}

export function DetailedView({ data }: Props) {
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('toutes');
  const active = useActiveSection(TOC.map(([id]) => id));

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
    }).sort((a, b) => verse(b) - verse(a)); // classement par aide versée, jamais par solde net
  }, [data.pays, q, region]);

  const ip = data.guerre.israel_palestine;
  const uk = data.guerre.ukraine;

  return (
    <div className="ui-stack">
      <div className="ui-toc-bar">
        <nav className="ui-toc" aria-label="Sommaire du mode détaillé">
          {TOC.map(([id, l]) => <a key={id} href={`#${id}`} aria-current={active === id}>{l}</a>)}
        </nav>
      </div>
      <Card id="pays" title={<>Table pays : aide au développement (<Terme t="APD">APD</Terme>) versée en 2024</>}>
        <p className="ui-card__desc">
          {data.pays.length} pays et territoires (base OCDE DAC2A). Unité : {data.meta.unite_pays || 'M USD courants'}, millions de dollars de l’année. Source : {data.meta.source}
        </p>
        <div className="ui-filters">
          <Field label="Pays" grow>
            <span className="ui-input-icon">
              <Search aria-hidden />
              <input className="ui-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou code (ex. MAR)" />
            </span>
          </Field>
          <Field label="Région">
          <select className="ui-select" value={region} onChange={(e) => setRegion(e.target.value)}>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === 'toutes' ? 'Toutes les régions' : r}
              </option>
            ))}
          </select>
          </Field>
          <span className="ui-count" aria-live="polite">{rows.length} lignes</span>
        </div>
        {rows.length > 0 && (<><div className="ui-table-wrap ui-table-wrap--tall ui-hide-mobile" tabIndex={0}>
          <table className="ui-table ui-table--keyed"><caption className="sr-only">Aide publique au développement versée en 2024 par pays receveur, remboursements de prêts à part</caption>
            <thead>
              <tr>
                <th scope="col" className="mid">Pays</th>
                <th scope="col" className="num-key">Versé 2024</th>
                <th scope="col" className="num-r">Remboursements de prêts reçus</th>
                <th scope="col" className="num-r">Solde net</th>
                <th scope="col" className="txt-l">Région</th>
                <th scope="col">Dons</th>
                <th scope="col">Multi. imputé</th>
                <th scope="col">Humanitaire</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.code}>
                  <td>
                    {p.nom} <span className="ui-code">{p.code}</span>
                    {(p.net_2024 ?? 0) < 0 && <span className="ui-code" style={{ display: 'block' }}>remboursements supérieurs au versé : solde négatif, pas une aide négative</span>}
                  </td>
                  <td className="num-key">{frNum(verse(p), 2)}</td>
                  <td className="num-r">{remboursements(p) > 0 ? frNum(remboursements(p), 2) : '0'}</td>
                  <td className="num-r">{(p.net_2024 ?? 0) < 0 ? <Bulle contenu={expliqueNet(p, frNum)}>{frNum(p.net_2024, 2)}</Bulle> : frNum(p.net_2024, 2)}</td>
                  <td className="txt-l">{p.region}</td>
                  <td>{frNum(p.dons_2024, 2)}</td>
                  <td>{frNum(p.multi_2024, 2)}</td>
                  <td>{frNum(p.huma_2024, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <RowCards
          label="Pays : aide 2024 (vue cartes)"
          tall
          items={rows.map((p) => ({
            key: p.code,
            title: p.nom,
            sub: <>{p.code}{p.region ? `, ${p.region}` : ''}</>,
            highlight: { label: 'versé 2024', value: frNum(verse(p), 2) },
            fields: [
              { label: 'Remboursements de prêts reçus', value: frNum(remboursements(p), 2) },
              { label: 'Solde net', value: frNum(p.net_2024, 2) },
              { label: 'Dons', value: frNum(p.dons_2024, 2) },
              { label: 'Multi. imputé', value: frNum(p.multi_2024, 2) },
              { label: 'Humanitaire', value: frNum(p.huma_2024, 2) },
            ],
          }))}
        />
        </>)}
        {rows.length === 0 && (
          <EmptyState title="Aucun pays ne correspond" action={<Button variant="secondary" onClick={() => { setQ(''); setRegion('toutes'); }}>Effacer les filtres</Button>}>
            Essayez un autre nom ou code, ou revenez à « Toutes les régions ».
          </EmptyState>
        )}
      </Card>

      <Card id="agregats" title={<>Totaux régionaux (<Terme t="OCDE">OCDE</Terme>)</>}>
        <div className="ui-table-wrap" tabIndex={0}>
        <table className="ui-table" data-num-from="2" data-cols="3"><caption className="sr-only">Agrégats régionaux OCDE</caption>
          <thead>
            <tr>
              <th scope="col">Agrégat</th>
              <th scope="col">Net 2024</th>
              <th scope="col">Multi. imputé</th>
            </tr>
          </thead>
          <tbody>
            {data.agregats.map((a) => (
              <tr key={a.code}>
                <td>
                  {a.nom} <span className="ui-code">{a.code}</span>
                </td>
                <td>{frNum(a.net_2024, 2)}</td>
                <td>{frNum(a.multi_2024, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </Card>

      <Card id="maghreb" title={<>{data.packs.maghreb.titre}</>}>
        <p className="ui-badges">
          <span className="ui-badge ui-badge--ok">{data.packs.maghreb.fiabilite}</span>
          <span className="ui-badge">{data.packs.maghreb.source}</span>
        </p>
        <p>
          Net bilatéral 2024 : <strong>{frNum(data.packs.maghreb.net_bilateral, 2)} M USD</strong>, multilatéral imputé{' '}
          {frNum(data.packs.maghreb.multilateral_impute, 2)}.
        </p>
        <div className="ui-table-wrap" tabIndex={0}>
        <table className="ui-table" data-num-from="2"><caption className="sr-only">Maghreb : aide par pays</caption>
          <thead>
            <tr>
              <th scope="col">Pays</th>
              <th scope="col">Net (solde)</th>
              <th scope="col">Multi</th>
              <th scope="col">Huma</th>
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
        </div>
      </Card>

      <Card id="ukraine" title={<>{uk.titre}</>}>
        <p className="ui-note">{uk.apd_dac2a.note}</p>
        <h3>Estimations hors APD</h3>
        <ul className="ui-list-cards">
          {uk.hors_apd_estimations.map((e) => (
            <li key={e.libelle}>
              <strong>
                {frNum(e.valeur_basse, 2)} {e.unite}
              </strong>{' '}
              : {e.libelle}
              <div className="ui-note">
                {e.organisme}, {e.annee}, {e.fiabilite}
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
          Kiel, part UE attribuée à la FR : <strong>{frNum(uk.cascade_ue.kiel_part_ue_attribuee_md_eur, 1)} Md€</strong> ;
          bilatéral + part UE : <strong>{frNum(uk.cascade_ue.kiel_bilateral_plus_part_ue_md_eur, 1)} Md€</strong> (
          {uk.cascade_ue.fiabilite}).
        </p>
        <h3>Manques documentés</h3>
        <ul>
          {uk.manques.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </Card>

      <Card id="israel-palestine" title={<>{ip.titre}</>}>
        <div className="ui-grid">
          <div>
            <h3>Israël</h3>
            <p className="ui-badges">
              <span className="ui-badge ui-badge--warn">{ip.israel.statut}</span>
              <span className="ui-badge ui-badge--ok">{ip.israel.fiabilite}</span>
            </p>
            <p>{ip.israel.preuve}</p>
            <p className="ui-note">{ip.israel.ne_pas_conclure}</p>
          </div>
          <div>
            <h3>{ip.territoires_palestiniens.nom}</h3>
            <p className="ui-badges">
              <span className="ui-badge ui-badge--ok">{ip.territoires_palestiniens.fiabilite}</span>
            </p>
            <p>
              Net 2024 : {frNum(ip.territoires_palestiniens.net['2024'], 2)} M USD, humanitaire{' '}
              {frNum(ip.territoires_palestiniens.humanitaire['2024'], 2)}.
            </p>
            <p className="ui-note">{ip.territoires_palestiniens.note}</p>
          </div>
        </div>
      </Card>

      {data.ue && (
        <Card id="ue" title={<>France ↔ Union européenne (2024)</>}>
          <p className="ui-badges">
            <span className="ui-badge ui-badge--warn">{data.ue.budget_ue_2024.fiabilite}</span>
          </p>
          <div className="ui-table-wrap ui-table-wrap--tall" tabIndex={0}>
            <table className="ui-table ui-table--kv"><caption className="sr-only">France et Union européenne en 2024</caption>
              <tbody>
                <tr><td>Prélèvement sur recettes UE (exécuté)</td><td>{frNum(data.ue.budget_ue_2024.psr_ue_execute_md_eur, 1)} Md€</td></tr>
                <tr><td>Ressources propres totales versées</td><td>{frNum(data.ue.budget_ue_2024.ressources_propres_totales_md_eur, 1)} Md€</td></tr>
                <tr><td>Dépenses UE en France (hors NGEU)</td><td>{frNum(data.ue.budget_ue_2024.depenses_ue_en_france_md_eur, 1)} Md€</td></tr>
                <tr><td>Solde net, méthode comptable</td><td>{frNum(data.ue.budget_ue_2024.solde_net_comptable_md_eur, 1)} Md€</td></tr>
                <tr><td>Solde net, méthode Commission</td><td>{frNum(data.ue.budget_ue_2024.solde_net_methode_commission_md_eur, 1)} Md€</td></tr>
                <tr><td>NextGenerationEU reçu</td><td>{frNum(data.ue.budget_ue_2024.ngeu_recus_md_eur, 1)} Md€</td></tr>
                {Object.entries(data.ue.budget_ue_2024.detail_ressources_md_eur).map(([k, v]) => (
                  <tr key={k}><td>dont ressource {k}</td><td>{frNum(v, 1)} Md€</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.ue.serie_psr_ue_jaune_plf_2027 && (
            <p>
              PSR-UE exécuté : {Object.entries(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_execute).map(([y, v]) => `${y} : ${frNum(v / 1000, 1)} Md€`).join(',')} ;
              <Terme t="LFI">LFI</Terme> 2026 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_lfi['2026'] / 1000, 1)} Md€ ; PLF 2027 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.psr_ue_lfi['2027_plf'] / 1000, 1)} Md€.
              Solde net 2025 : {frNum(data.ue.serie_psr_ue_jaune_plf_2027.solde_net_2025.comptable_md_eur, 1)} Md€ (comptable), {frNum(data.ue.serie_psr_ue_jaune_plf_2027.solde_net_2025.commission_hors_ngeu_md_eur, 1)} Md€ (Commission, hors NGEU).
            </p>
          )}
          <p className="ui-note">{data.ue.budget_ue_2024.pourquoi_partiel}</p>
          <p className="ui-note">{data.ue.apd_via_ue_musd.note}</p>
        </Card>
      )}

      {data.ukraine_via_ue && (
        <Card id="ukraine-ue" title={<>Ukraine : ce que la France paie via l’Union européenne</>}>
          <p className="ui-note">{data.ukraine_via_ue.avertissement}</p>
          <div className="ui-table-wrap ui-table-wrap--tall" tabIndex={0}>
            <table className="ui-table"><caption className="sr-only">Ukraine : ce que la France paie via l’Union européenne</caption>
              <thead><tr><th scope="col">Dispositif</th><th scope="col">Nature</th><th scope="col">Montant France</th><th scope="col">Statut</th></tr></thead>
              <tbody>
                {data.ukraine_via_ue.flux.map((f) => (
                  <tr key={f.id}>
                    <td><a href={f.source} target="_blank" rel="noreferrer">{f.libelle}</a></td>
                    <td>{f.nature}</td>
                    <td>
                      {f.montant_france_md_eur != null
                        ? `${frNum(f.montant_france_md_eur, 1)} Md€`
                        : f.montant_france_meur
                          ? Object.entries(f.montant_france_meur).map(([k, v]) => `${k} : ${frNum(v, 1)} M€`).join(',')
                          : 'non chiffré'}
                    </td>
                    <td>{f.statut}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{data.ukraine_via_ue.lecture}</p>
        </Card>
      )}

      {data.series_maghreb_afrique && (
        <Card id="series" title={<>Maghreb et Afrique, 2015–2024 (APD nette, M USD courants)</>}>
          <div className="ui-table-wrap ui-table-wrap--tall" tabIndex={0}>
            <table className="ui-table" data-num-from="2"><caption className="sr-only">Maghreb et Afrique, 2015 à 2024</caption>
              <thead><tr><th scope="col">Zone</th>{data.series_maghreb_afrique.meta.annees.map((y) => <th scope="col" key={y}>{y}</th>)}</tr></thead>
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
        </Card>
      )}

      {data.fep && (
        <Card id="fep" title={<>Facilité européenne pour la paix (FEP)</>}>
          <p>
            Contribution du ministère des Affaires étrangères :{' '}
            <strong>{frNum(data.fep.contribution_meae_programme_105['2025_meur'], 1)} M€</strong> en 2025 et{' '}
            <strong>{frNum(data.fep.contribution_meae_programme_105['2026_plf_meur'], 1)} M€</strong> en 2026 (PLF). Plafond de la
            facilité : {frNum(data.fep.plafond_fep_md_eur.initial, 1)} → {frNum(data.fep.plafond_fep_md_eur.actuel, 0)} Md€.
          </p>
          <p className="ui-note">{data.fep.contribution_meae_programme_105.perimetre}</p>
          <p className="ui-note">{data.fep.nature}</p>
          <ul>
            {data.fep.sources.map((x) => (
              <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.nom}</a> : <em>{x.citation}</em></li>
            ))}
          </ul>
          <h3>Manques</h3>
          <ul>{data.fep.manques.map((m) => <li key={m}>{m}</li>)}</ul>
        </Card>
      )}

      {data.multilaterales && (
        <Card id="multilaterales" title={<>Organisations multilatérales (APD nette, M USD)</>}>
          <div className="ui-table-wrap ui-table-wrap--tall" tabIndex={0}>
            <table className="ui-table" data-num-from="2"><caption className="sr-only">Organisations multilatérales</caption>
              <thead><tr><th scope="col">Organisation</th><th scope="col">2020</th><th scope="col">2022</th><th scope="col">2024</th></tr></thead>
              <tbody>
                {data.multilaterales.map((m) => (
                  <tr key={m.code}>
                    <td>{m.nom} <span className="ui-code">{m.code}</span></td>
                    <td>{frNum(m.net['2020'], 1)}</td><td>{frNum(m.net['2022'], 1)}</td><td>{frNum(m.net['2024'], 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card id="fichiers" title={<>Connecteurs & fichiers</>}>
        <ul>
          <li>
            Données UI : <code>app/public/aide-app.json</code> (généré depuis <code>data/</code>)
          </li>
          <li>
            Complet : <code>data/aide-par-pays.json</code> ; guerre : <code>data/aide-guerre-et-geopolitique.json</code> ; UE/FEP : <code>data/international/</code>
          </li>
          <li>
            Connecteurs : <code>python3 -m connectors oecd_apd</code>, <code>decp_ods</code>, <code>check</code>. Build historique : <code>python3 tools/build_aides.py</code> (extractions <code>data/raw/dac2a_*.csv</code>)
          </li>
          <li>
            Catalogue : <code>SOURCES.md</code> / <code>sources.json</code>
          </li>
        </ul>
      </Card>
    </div>
  );
}
