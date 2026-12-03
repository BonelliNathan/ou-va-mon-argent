import { useMemo, useState } from 'react';
import type { Mode, PrixLigne, PrixUnitaires } from '../lib/types';
import { frNum } from '../lib/format';

const CATS = [['chaise', 'Chaise'], ['table', 'Table'], ['bureau', 'Bureau']] as const;

export function PrixUnitairesView({ data, mode }: { data: PrixUnitaires; mode: Mode }) {
  const [cat, setCat] = useState<PrixLigne['categorie']>('chaise');
  const rows = useMemo(() => data.lignes.filter((l) => l.categorie === cat).sort((a, b) => a.annee - b.annee || a.prix_ht - b.prix_ht), [data, cat]);
  const g = data.groupes[cat];
  return (
    <section className="panel">
      <h2>Prix unitaires — mobilier (premier relevé)</h2>
      <p className="warn"><strong>Échantillon minuscule, non comparable.</strong> {data.meta.avertissement}</p>
      <p>
        {CATS.map(([k, l]) => (
          <button key={k} className={k === cat ? 'active' : ''} onClick={() => setCat(k)}>{l} ({data.groupes[k].lignes})</button>
        ))}
      </p>
      <p>
        {Object.entries(g.par_annee).map(([a, v]) => (
          <span key={a}>{a} : {frNum(v.min_ht, 2)}–{frNum(v.max_ht, 2)} € HT ({v.n} lignes, {v.acheteurs} acheteur{v.acheteurs > 1 ? 's' : ''}) · </span>
        ))}
      </p>
      <table>
        <thead>
          <tr><th>Année</th><th>Acheteur</th><th>Désignation</th><th>€ HT</th><th>€ TTC</th><th>Nature du prix</th>{mode === 'detaille' && <th>Limites</th>}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.annee}</td>
              <td><a href={r.source_url} target="_blank" rel="noreferrer">{r.acheteur}</a></td>
              <td>{r.description}{!r.retenu && ' — offre non retenue'}</td>
              <td>{frNum(r.prix_ht, 2)}</td>
              <td title={r.ttc_origine}>{frNum(r.prix_ttc, 2)}{r.ttc_origine.startsWith('calc') ? '*' : ''}</td>
              <td>{r.type_prix}</td>
              {mode === 'detaille' && <td>{r.limites.join(' ; ')}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      <p><small>* TTC calculé avec une TVA de {data.meta.tva_hypothese_pct} % quand la source ne le donne pas. Aucune indexation par l’inflation : les années ne sont pas comparables.</small></p>
      {mode === 'detaille' && (
        <>
          <h3>Pourquoi ce n’est pas comparable</h3>
          <ul>{data.meta.pas_comparable.map((p) => <li key={p}>{p}</li>)}</ul>
          <h3>Panier sans prix unitaire</h3>
          {data.paniers.map((p) => (
            <p key={p.acheteur}>
              <a href={p.source_url} target="_blank" rel="noreferrer">{p.acheteur}</a> — {p.panier}. Totaux HT :{' '}
              {Object.entries(p.offres_total_ht).map(([k, v]) => `${k} ${frNum(v, 2)} €`).join(' · ')} (retenu : {p.retenu}). {p.note}
            </p>
          ))}
          <h3>Lus, sans prix unitaire exploitable</h3>
          <ul>{data.sans_prix_unitaire_lus.map((s) => <li key={s.acheteur}>{s.acheteur} — {s.acte} : {s.constat}</li>)}</ul>
        </>
      )}
    </section>
  );
}
