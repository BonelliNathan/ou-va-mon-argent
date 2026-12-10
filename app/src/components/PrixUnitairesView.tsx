import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Mode, PrixLigne, PrixUnitaires } from '../lib/types';
import { frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';
import { Button, Callout, Card, ChartFrame, Tabs, Terme } from '../ui';
import { Barres, COULEURS, graduations } from '../ui/Barres';
import { RowCards } from '../ui/RowCards';
import { LIGNES_VISIBLES, texteEtAutres, topEtAutres } from '../lib/topEtAutres';

const CATS = [['chaise', 'Chaise'], ['table', 'Table'], ['bureau', 'Bureau']] as const;
type Cat = PrixLigne['categorie'];
type Pt = PrixLigne & { k: string; lbl: string; prixLbl?: string };

function Tip({ r }: { r: Pt }) {
  return (
    <>
      <strong>{r.description}</strong>
      <div className="ui-tooltip__value">{frNum(r.prix_ht, 2)} € <small>HT</small></div>
      <p>{r.acheteur}, {r.annee}, {r.type_prix}</p>
      {!r.retenu && <em>Offre non retenue</em>}
    </>
  );
}

function PrixTable({ rows, detail }: { rows: PrixLigne[]; detail: boolean }) {
  return (
    <>
    <RowCards
      label="Prix unitaires (vue cartes)"
      items={rows.map((r, i) => ({
        key: `${i}`,
        title: r.description,
        sub: <>{r.annee}<span className="ui-rowcard__sub-sep" /><a href={r.source_url} target="_blank" rel="noreferrer">{r.acheteur}</a>{!r.retenu && <><span className="ui-rowcard__sub-sep" />offre non retenue</>}</>,
        highlight: { label: '€ HT', value: frNum(r.prix_ht, 2) },
        fields: [
          { label: '€ TTC', value: <span title={r.ttc_origine}>{frNum(r.prix_ttc, 2)}{r.ttc_origine.startsWith('calc') ? '*' : ''}</span> },
          { label: 'Nature du prix', value: r.type_prix },
          ...(detail ? [{ label: 'Limites', value: r.limites.join(' ; '), full: true }] : []),
        ],
      }))}
    />
    <div className="ui-table-wrap ui-hide-mobile" tabIndex={0} role="region" aria-label="Tableau des prix unitaires">
      <table className="ui-table"><caption className="sr-only">Prix unitaires relevés dans les marchés publics</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="num">Année</th><th scope="col" className="mid">Acheteur</th><th scope="col" className="wide">Désignation</th><th scope="col" className="num">€ HT</th><th scope="col" className="num">€ TTC</th><th scope="col" className="mid">Nature du prix</th>
                      {detail && <th scope="col" className="wide">Limites</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td className="num">{r.annee}</td>
                        <td><a href={r.source_url} target="_blank" rel="noreferrer">{r.acheteur} <ExternalLink size={12} aria-label="(nouvel onglet)" /></a></td>
                        <td>{r.description}{!r.retenu && <span className="ui-code">Offre non retenue</span>}</td>
                        <td className="num"><strong>{frNum(r.prix_ht, 2)}</strong></td>
                        <td className="num" title={r.ttc_origine}>{frNum(r.prix_ttc, 2)}{r.ttc_origine.startsWith('calc') ? '*' : ''}</td>
                        <td>{r.type_prix}</td>
                        {detail && <td>{r.limites.join(' ; ')}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
    </div>
    </>
  );
}

export function PrixUnitairesView({ data, mode }: { data: PrixUnitaires; mode: Mode }) {
  const narrow = useNarrow();
  const theme = COULEURS;
  const [cat, setCat] = useState<Cat>('chaise');
  const rows = useMemo(() => data.lignes.filter((l) => l.categorie === cat).sort((a, b) => a.annee - b.annee || a.prix_ht - b.prix_ht), [data, cat]);
  const tousLesPts: Pt[] = useMemo(() => rows.map((r, i) => ({ ...r, k: `${i}`, lbl: `${r.annee}, ${r.description}`, prixLbl: `${frNum(r.prix_ht, 2)} €` })), [rows]);
  // Mode simple : les 5 prix les plus hauts. Des prix unitaires ne s'additionnent pas : pas de ligne « Autres », seulement leur nombre.
  const classement = useMemo(() => (mode === 'simple' ? topEtAutres(tousLesPts, LIGNES_VISIBLES, (r) => r.prix_ht) : { principales: tousLesPts, autres: [] as Pt[], sommeAutres: 0 }), [tousLesPts, mode]);
  const pts = classement.principales;
  const g = data.groupes[cat];
  const detail = mode === 'detaille';
  const [sel, setSel] = useState<string | null>(null);
  const selRow = pts.find((r) => r.k === sel) || null;

  return (
    <div className="ui-stack">
      <Card
        kicker="Mobilier, premier relevé"
        title="Prix unitaires lus dans les marchés publics"
        actions={
          <Tabs
            items={CATS.map(([k, l]) => ({ value: k as Cat, label: `${l} (${data.groupes[k].lignes})` }))}
            value={cat}
            onChange={setCat}
            label="Catégorie de mobilier"
          />
        }
      >
        <Callout tone="warn"><strong>Échantillon minuscule, non comparable.</strong> {data.meta.avertissement}</Callout>
        {pts.length > 0 && (
          <ChartFrame
            label={`Prix unitaires HT : ${cat}`}
            table={{ caption: `Prix unitaires HT relevés : ${cat}`, head: ['Année et désignation', 'Prix HT', 'Offre'], rows: tousLesPts.map((r) => [r.lbl ?? "", r.prixLbl ?? "", r.retenu ? 'retenue' : 'non retenue']) }}
            legend={<>
              <span><i style={{ background: theme.brand }} />Offre retenue</span>
              <span><i style={{ background: theme.muted }} />Offre non retenue</span>
            </>}
          >
            <Barres
              key={cat}
              barres={pts.map((r) => ({
                cle: r.k,
                libelle: r.lbl,
                valeur: r.prix_ht,
                etiquette: r.prixLbl ?? '',
                couleur: r.retenu ? theme.brand : theme.muted,
                aria: `${r.description}, ${r.acheteur}, ${r.annee} : ${frNum(r.prix_ht, 2)} € HT. Entrée pour le détail`,
              }))}
              graduations={graduations(0, Math.max(...pts.map((r) => r.prix_ht)), narrow ? 2 : 4)}
              format={(v) => `${frNum(v, 0)}\u00a0€`}
              sel={sel}
              onActiver={setSel}
              info={narrow ? undefined : (cle) => { const r = pts.find((x) => x.k === cle); return r && <Tip r={r} />; }}
              largeurLibelle={narrow ? '7.75rem' : '17.5rem'}
              lignes={narrow ? 3 : 2}
              reserve="4.4em"
            />
          </ChartFrame>
        )}
        {classement.autres.length > 0 && (
          <p className="ui-note">Les {pts.length} prix les plus élevés, {texteEtAutres(classement.autres.length, 'ligne', 'lignes')} dans le tableau plus bas.</p>
        )}
        <ul className="ui-ranges" aria-label="Fourchette de prix par année">
          {Object.entries(g.par_annee).map(([a, v]) => (
            <li key={a} className="ui-range">
              <span className="ui-range__yr">{a}</span>
              {v.min_ht === v.max_ht ? (
                <span className="ui-range__val"><span className="ui-range__num">{frNum(v.min_ht, 2)}</span> € HT</span>
              ) : (
                <span className="ui-range__val">
                  <span className="ui-range__de">de</span> <span className="ui-range__num">{frNum(v.min_ht, 2)}</span>
                  <span className="ui-range__de"> à</span> <span className="ui-range__num">{frNum(v.max_ht, 2)}</span> € HT
                </span>
              )}
              <span className="ui-range__meta">{v.n} ligne{v.n > 1 ? 's' : ''}, {v.acheteurs} acheteur{v.acheteurs > 1 ? 's' : ''}</span>
            </li>
          ))}
        </ul>
        <div className="ui-explain-slot">
          {selRow ? (
            <div className="ui-explain" role="status">
              <strong>{selRow.description}</strong>
              <div className="tnum">{frNum(selRow.prix_ht, 2)} € HT, {frNum(selRow.prix_ttc, 2)} € TTC{selRow.ttc_origine.startsWith('calc') ? '*' : ''}</div>
              <p>
                {selRow.acheteur}, {selRow.annee}, {selRow.type_prix}{!selRow.retenu && ', offre non retenue'}.{' '}
                <a href={selRow.source_url} target="_blank" rel="noreferrer">Source</a>
              </p>
              <Button variant="ghost" onClick={(ev) => { ev.currentTarget.blur(); setSel(null); }}>Fermer</Button>
            </div>
          ) : <p className="ui-explain-slot__ph">Cliquez une barre pour afficher le détail du prix.</p>}
        </div>
        {detail ? (
          <PrixTable rows={rows} detail />
        ) : (
          <details className="ui-disclosure">
            <summary>Voir les {rows.length} lignes en tableau (source, TTC, nature du prix)</summary>
            <PrixTable rows={rows} detail={false} />
          </details>
        )}
        <p className="ui-note"><Terme t="HT">HT</Terme> : sans la TVA. <Terme t="TTC">TTC</Terme> : avec la TVA. * TTC calculé avec une TVA de {data.meta.tva_hypothese_pct} % quand la source ne le donne pas. Aucune indexation par l’inflation : les années ne sont pas comparables.</p>
      </Card>
      {detail && (
        <Card title="Méthode et limites">
          <h3>Pourquoi ce n’est pas comparable</h3>
          <ul className="ui-prose">{data.meta.pas_comparable.map((p) => <li key={p}>{p}</li>)}</ul>
          <h3>Panier sans prix unitaire</h3>
          {data.paniers.map((p) => (
            <p key={p.acheteur} className="ui-prose">
              <a href={p.source_url} target="_blank" rel="noreferrer">{p.acheteur}</a> : {p.panier}. Totaux HT :{' '}
              {Object.entries(p.offres_total_ht).map(([k, v]) => `${k} ${frNum(v, 2)} €`).join(', ')} (retenu : {p.retenu}). {p.note}
            </p>
          ))}
          <h3>Lus, sans prix unitaire exploitable</h3>
          <ul className="ui-prose">{data.sans_prix_unitaire_lus.map((s) => <li key={s.acheteur}>{s.acheteur} : {s.acte} : {s.constat}</li>)}</ul>
        </Card>
      )}
    </div>
  );
}
