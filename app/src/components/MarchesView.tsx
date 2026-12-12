import { useMemo, useState } from 'react';
import type { Acheteur, Marches, Mode } from '../lib/types';
import { casseTitre, frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';
import { Search } from 'lucide-react';
import { Badge, Button, Callout, Card, ChartFrame, EmptyState, Field, Switch, fiabTone, Terme } from '../ui';
import { Barres, COULEURS } from '../ui/Barres';
import { RowCards } from '../ui/RowCards';
import { LIGNES_VISIBLES, texteEtAutres, topEtAutres } from '../lib/topEtAutres';

const label = (a: Acheteur) => (a.nom ? casseTitre(a.nom) : `SIRET ${a.id}`);

function Tip({ a }: { a: Acheteur }) {
  return (
    <>
      <strong>{label(a)}</strong>
      <div className="ui-tooltip__value">{frNum(a.taux, 1)} % <small>d’offre unique</small></div>
      <p>{a.unique} marchés sur {a.connus} à nombre d’offres connu.</p>
      {a.taux_hors_spmc != null && <p>Hors marchés sans mise en concurrence : {frNum(a.taux_hors_spmc, 1)} %</p>}
      {a.procedure && <p>Procédure dominante : {a.procedure}</p>}
      {a.cpv.length > 0 && <p>Secteurs (CPV) des offres uniques : {a.cpv.join(', ')}</p>}
      <em>Un taux élevé n’est pas une preuve d’irrégularité.</em>
    </>
  );
}

function Simple({ data }: { data: Marches }) {
  const narrow = useNarrow();
  const theme = COULEURS;
  const [min, setMin] = useState(200);
  const [robuste, setRobuste] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const classement = useMemo(
    () =>
      topEtAutres(robuste
        ? data.acheteurs.filter((a) => (a.n_robuste || 0) >= Math.max(20, min / 10) && a.taux_robuste != null && !a.centrale).map((a) => ({ ...a, taux: a.taux_robuste as number }))
        : data.acheteurs.filter((a) => a.connus >= min)
      , LIGNES_VISIBLES, (a) => a.taux),
    [data, min, robuste],
  );
  // Les taux ne s'additionnent pas : pas de ligne « Autres », seulement le nombre d'acheteurs non montrés.
  const rows = classement.principales;
  const rowsLbl = useMemo(() => rows.map((a) => ({ ...a, tauxPct: `${frNum(a.taux, 0)} %` })), [rows]);
  const selRow = rows.find((a) => a.id === sel) || null;
  const ref = robuste && data.reference.taux_robuste_national_pct ? data.reference.taux_robuste_national_pct : data.reference.taux_national_pct;
  return (
    <Card
      kicker={`Classement, ${data.meta.annee}`}
      title="Quels acheteurs reçoivent le plus souvent une seule offre ?"
      desc={<span className="ui-card__desc--reserve">Moyenne nationale : <strong>{frNum(ref, 1)} %</strong>{robuste ? ' (indicateur robuste)' : ' des marchés à nombre d’offres connu'}. En rouge : acheteurs à 50 % ou plus.</span>}
    >
      <div className="ui-filters">
        <div style={{ flex: '2 1 320px', minWidth: 0 }}>
          <Switch checked={robuste} onChange={setRobuste} title="Gros marchés seulement (indicateur robuste)">
            Marchés ≥ 40 000 €, hors sans-concurrence et marchés subséquents d’accords-cadres ; centrales d’achat exclues
            {data.reference.taux_robuste_national_pct != null && <> (national {frNum(data.reference.taux_robuste_national_pct, 1)} %)</>}.
          </Switch>
        </div>
        <Field label="Taille minimale de l’acheteur">
          <select className="ui-select" value={min} onChange={(e) => setMin(Number(e.target.value))}>
            {[50, 100, 200, 500, 1000].map((v) => <option key={v} value={v}>Au moins {v} marchés</option>)}
          </select>
        </Field>
      </div>
      <ChartFrame
        label="Graphique : taux d’offre unique par acheteur"
        table={{ caption: `Taux d’offre unique par acheteur, ${data.meta.annee}`, head: ['Acheteur', 'Marchés à nombre d’offres connu', 'Offre unique'], rows: rowsLbl.map((a) => [label(a), frNum(a.connus, 0), a.tauxPct]) }}
        legend={<>
          <span><i style={{ background: theme.accent }} />≥ 50 % d’offre unique</span>
          <span><i style={{ background: theme.brand }} />&lt; 50 %</span>
          <span><i className="line" />Moyenne nationale</span>
        </>}
      >
        <Barres
          key={`${min}-${robuste}`}
          barres={rowsLbl.map((a) => ({
            cle: a.id,
            libelle: label(a),
            valeur: a.taux,
            etiquette: a.tauxPct,
            couleur: a.taux >= 50 ? theme.accent : theme.brand,
            aria: `${label(a)} : ${frNum(a.taux, 1)} % d’offre unique. Entrée pour le détail`,
          }))}
          graduations={narrow ? [0, 50, 100] : [0, 25, 50, 75, 100]}
          format={(v) => `${v}\u00a0%`}
          reference={ref}
          sel={sel}
          onActiver={setSel}
          info={narrow ? undefined : (cle) => { const a = rows.find((x) => x.id === cle); return a && <Tip a={a} />; }}
          largeurLibelle={narrow ? '8.25rem' : '16.25rem'}
          reserve="2.8em"
        />
      </ChartFrame>
      {classement.autres.length > 0 && (
        <p className="ui-note">{texteEtAutres(classement.autres.length, 'acheteur', 'acheteurs')} avec cette taille minimale : voir le mode détaillé.</p>
      )}
      <div className="ui-explain-slot">
        {selRow ? (
          <div className="ui-explain" role="status">
            <strong>{label(selRow)}</strong>
            <div className="tnum">{frNum(selRow.taux, 1)} % d’offre unique ({selRow.unique} marchés sur {selRow.connus} à nombre d’offres connu)</div>
            <p>
              {selRow.taux_hors_spmc != null && <>Hors marchés sans mise en concurrence : {frNum(selRow.taux_hors_spmc, 1)} %. </>}
              {selRow.procedure && <>Procédure dominante : {selRow.procedure}. </>}
              {selRow.cpv.length > 0 && <>Secteurs (CPV) des offres uniques : {selRow.cpv.join(', ')}.</>}
            </p>
            <Button variant="ghost" onClick={(ev) => { ev.currentTarget.blur(); setSel(null); }}>Fermer</Button>
          </div>
        ) : <p className="ui-explain-slot__ph">Cliquez une barre pour afficher le détail de l’acheteur.</p>}
      </div>
      <Callout>{data.meta.avertissement}</Callout>
    </Card>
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
    <div className="ui-stack">
      <Card kicker={`Données, ${data.meta.annee}`} title="Offre unique par acheteur" desc={<>{data.meta.note}</>}>
        <div className="ui-badges">
          <Badge tone={fiabTone(data.meta.fiabilite)}>Fiabilité : {data.meta.fiabilite}</Badge>
          <Badge>Source : {data.meta.source}</Badge>
        </div>
        <div className="ui-filters">
          <Field label="Acheteur" grow>
            <span className="ui-input-icon">
              <Search aria-hidden />
              <input className="ui-input" type="search" placeholder="Nom ou SIRET" value={q} onChange={(e) => setQ(e.target.value)} />
            </span>
          </Field>
          <Field label="Taille minimale">
            <select className="ui-select" value={min} onChange={(e) => setMin(Number(e.target.value))}>
              {[50, 100, 200, 500].map((v) => <option key={v} value={v}>≥ {v} marchés</option>)}
            </select>
          </Field>
          <span className="ui-count" aria-live="polite">{rows.length} lignes (max 300)</span>
        </div>
        {rows.length > 0 && (
        <>
        <RowCards
          label="Acheteurs : offre unique (vue cartes)"
          tall
          items={rows.map((a) => ({
            key: a.id,
            title: label(a),
            sub: <>{a.id}{a.centrale ? `, centrale d’achat (${a.centrale})` : ''}</>,
            highlight: { label: 'offre unique', value: `${frNum(a.taux, 1)} %` },
            fields: [
              { label: 'Marchés', value: a.connus },
              { label: 'Offre unique', value: a.unique },
              { label: 'Sans achats non mis en concurrence', value: a.taux_hors_spmc != null ? `${frNum(a.taux_hors_spmc, 1)} %` : '—' },
              { label: 'Robuste (≥ 40 k€)', value: a.taux_robuste != null ? `${frNum(a.taux_robuste, 1)} % (${a.n_robuste})` : '—' },
              { label: 'Procédure dominante', value: a.procedure || '—' },
              { label: 'CPV', value: a.cpv.join(', ') || '—' },
              { label: 'Montant déclaré', value: `${frNum(a.montant_eur / 1e6, 1)} M€`, full: true },
            ],
          }))}
        />
        <div className="ui-table-wrap ui-table-wrap--tall ui-hide-mobile" tabIndex={0}>
          <table className="ui-table"><caption className="sr-only">Offre unique par acheteur</caption>
            <thead><tr><th scope="col" className="wide">Acheteur</th><th scope="col" className="num">Marchés</th><th scope="col" className="num">Offre unique</th><th scope="col" className="num">Taux</th><th scope="col" className="num">Sans <Terme t="SPMC">SPMC</Terme></th><th scope="col" className="num">Gros marchés (≥ 40 000 €)</th><th scope="col" className="mid">Procédure dominante</th><th scope="col"><abbr title="Code du vocabulaire commun des marchés : le type de produit ou de service">CPV</abbr></th><th scope="col" className="num">Montant déclaré</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{label(a)} <span className="ui-code">{a.id}{a.centrale ? `, centrale d’achat (${a.centrale})` : ''}</span></td>
                  <td className="num">{a.connus}</td><td className="num">{a.unique}</td><td className="num"><strong>{frNum(a.taux, 1)} %</strong></td>
                  <td className="num">{a.taux_hors_spmc != null ? `${frNum(a.taux_hors_spmc, 1)} %` : '—'}</td>
                  <td className="num">{a.taux_robuste != null ? `${frNum(a.taux_robuste, 1)} % (${a.n_robuste})` : '—'}</td>
                  <td>{a.procedure || '—'}</td><td className="nowrap">{a.cpv.join(', ') || '—'}</td><td className="num">{frNum(a.montant_eur / 1e6, 1)} M€</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
        )}
        {rows.length === 0 && (
          <EmptyState title="Aucun acheteur ne correspond à ces filtres" action={<Button variant="secondary" onClick={() => { setQ(''); setMin(50); }}>Effacer les filtres</Button>}>
            Modifiez le nom ou le SIRET, ou baissez la taille minimale.
          </EmptyState>
        )}
        <p className="ui-note">Montant déclaré : somme des montants publiés, souvent des plafonds d’accords-cadres.</p>
      </Card>
      <Card title="Par procédure">
        <div className="ui-table-wrap" tabIndex={0}><table className="ui-table" data-num-from="2"><caption className="sr-only">Offre unique par procédure</caption><thead><tr><th scope="col">Procédure</th><th scope="col">Marchés</th><th scope="col">Offre unique</th></tr></thead><tbody>
          {data.par_procedure.map((p) => <tr key={p.procedure}><td>{p.procedure}</td><td>{frNum(p.total)}</td><td>{frNum(p.taux_offre_unique_pct, 1)} %</td></tr>)}
        </tbody></table></div>
      </Card>
      <Card title="Qualité par système de publication">
        <div className="ui-table-wrap" tabIndex={0}><table className="ui-table" data-num-from="2"><caption className="sr-only">Qualité des données par système de publication</caption><thead><tr><th scope="col">Source</th><th scope="col">Marchés</th><th scope="col">Offres manquantes</th><th scope="col">Offre unique</th></tr></thead><tbody>
          {data.par_systeme_source.map((p) => <tr key={p.source}><td>{p.source}</td><td>{frNum(p.total)}</td><td>{frNum(p.offres_manquantes_pct, 1)} %</td><td>{frNum(p.taux_offre_unique_pct, 1)} %</td></tr>)}
        </tbody></table></div>
        <p className="ui-note">Détail et hypothèses : <code>docs/offre-unique-pourquoi.md</code>.</p>
      </Card>
    </div>
  );
}

export function MarchesView({ data, mode }: { data: Marches; mode: Mode }) {
  return mode === 'simple' ? <Simple data={data} /> : <Detailed data={data} />;
}
