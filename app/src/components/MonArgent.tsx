// Simulateur « Où va mon argent » : saisie (impôt payé ou salaire brut) et répartition selon le budget de l'État.
// Tout est calculé dans le navigateur. Méthode : docs/methode-mon-argent.md.
import { useState } from 'react';
import type { Mode } from '../lib/types';
import { frNum, frParts } from '../lib/format';
import { court, repartir, totalNet, type Simulateur } from '../lib/budget';
import { BAREME_2026 } from '../lib/impot';
import type { MonArgent } from '../hooks/useMonArgent';
import { Button, Callout, Card, Field, TableWrap, Tabs } from '../ui';

const MODES_SAISIE = [
  { value: 'impot' as const, label: 'Je connais mon impôt' },
  { value: 'salaire' as const, label: 'J’indique mon salaire' },
];
const eur = (n: number, d = 0) => `${frNum(n, d)} €`;

export function SimForm({ argent }: { argent: MonArgent }) {
  const { saisie: s, set, memoriser, setMemoriser, effacer, estimation: e } = argent;
  return (
    <form className="ui-sim" onSubmit={(ev) => ev.preventDefault()} aria-label="Calculer où va mon argent">
      <Tabs items={MODES_SAISIE} value={s.mode} onChange={(mode) => set({ mode })} label="Ce que je connais" role="group" variant="brand" dataAttr="data-sim-mode" />
      {s.mode === 'impot' ? (
        <div className="ui-sim__row">
          <Field label="Mon impôt sur le revenu de l’année (€)" grow>
            <input className="ui-input ui-input--big" inputMode="decimal" autoComplete="off" placeholder="ex. 2 340" value={s.impot} onChange={(ev) => set({ impot: ev.target.value })} data-sim-impot />
            <span className="ui-sim__hint">Le montant « impôt sur le revenu net » de ton avis d’impôt.</span>
          </Field>
        </div>
      ) : (
        <>
          <div className="ui-sim__row">
            <Field label="Situation">
              <select className="ui-select" value={s.situation} onChange={(ev) => set({ situation: ev.target.value as typeof s.situation })} data-sim-situation>
                <option value="seul">Seul(e)</option>
                <option value="couple">En couple marié ou pacsé</option>
              </select>
            </Field>
            <Field label="Enfants à charge">
              <select className="ui-select" value={s.enfants} onChange={(ev) => set({ enfants: Number(ev.target.value) })}>
                {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
          </div>
          <div className="ui-sim__row">
            <Field label={s.situation === 'couple' ? 'Salaire brut annuel, toi (€)' : 'Salaire brut annuel (€)'}>
              <input className="ui-input" inputMode="decimal" autoComplete="off" placeholder="ex. 36 000" value={s.brut1} onChange={(ev) => set({ brut1: ev.target.value })} data-sim-brut />
            </Field>
            {s.situation === 'couple' && (
              <Field label="Salaire brut annuel, conjoint (€)">
                <input className="ui-input" inputMode="decimal" autoComplete="off" placeholder="ex. 30 000" value={s.brut2} onChange={(ev) => set({ brut2: ev.target.value })} />
              </Field>
            )}
          </div>
          {s.situation === 'seul' && s.enfants > 0 && (
            <label className="ui-check">
              <input type="checkbox" checked={s.parentIsole} onChange={(ev) => set({ parentIsole: ev.target.checked })} />
              <span>J’élève seul(e) mes enfants (case T)</span>
            </label>
          )}
          <p className="ui-sim__hint">
            {e
              ? <>Estimation : impôt sur le revenu <strong>{eur(e.ir.impot)}</strong>. CSG et CRDS sur ton salaire : {eur(e.csgCrds)}, versées à la Sécurité sociale et à la Cades, non réparties ici. TVA non estimée.</>
              : <>Salarié du privé, barème 2026 sur les revenus 2025. Ton avis d’impôt fait foi.</>}
          </p>
        </>
      )}
      <div className="ui-sim__privacy">
        <span>Calcul fait dans ton navigateur : rien n’est envoyé.</span>
        <label className="ui-check">
          <input type="checkbox" checked={memoriser} onChange={(ev) => setMemoriser(ev.target.checked)} />
          <span>Se souvenir sur cet appareil</span>
        </label>
        <button type="button" className="ui-linkbtn" onClick={effacer}>Effacer</button>
      </div>
    </form>
  );
}

/** Barres horizontales HTML : une ligne par mission, montant à droite. */
function Barres({ sim, base, max }: { sim: Simulateur; base: number; max?: number }) {
  const parts = repartir(sim, base);
  const liste = max ? parts.slice(0, max) : parts;
  const d = base < 1000 ? 2 : 0;
  const top = parts[0].part;
  return (
    <ol className="ui-parts">
      {liste.map((m) => (
        <li key={m.nom} className="ui-parts__row">
          <span className="ui-parts__name" title={m.nom}>{court(m.nom)}</span>
          <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${(m.part / top) * 100}%` }} /></span>
          <span className="ui-parts__val tnum">{eur(m.montant, d)}</span>
          <span className="ui-parts__pct tnum">{frNum(m.part * 100, 1)} %</span>
        </li>
      ))}
    </ol>
  );
}

function Methode({ sim }: { sim: Simulateur }) {
  const net = totalNet(sim);
  return (
    <Card kicker="Méthode" title="Comment ta part est calculée">
      <div className="ui-prose">
        <p>Chaque euro d’impôt est réparti comme les {frNum(net / 1e9, 1)} milliards d’euros de dépenses du budget général voté pour 2026 (crédits de paiement de l’état B de la loi de finances), hors remboursements et dégrèvements d’impôts.</p>
        <ul>
          <li>C’est une convention : en France, aucun impôt n’est affecté à une dépense précise (principe d’universalité budgétaire).</li>
          <li>Le budget de l’État ne couvre ni la Sécurité sociale ni les collectivités locales : ta CSG et tes impôts locaux financent d’autres budgets.</li>
          <li>Ce sont des crédits votés, pas des dépenses exécutées.</li>
        </ul>
        <p>Sources : <a href={sim.budget.source_url} target="_blank" rel="noreferrer">{sim.budget.loi}, état B</a> ; <a href="https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf" target="_blank" rel="noreferrer">brochure pratique IR 2026</a> ; <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2302" target="_blank" rel="noreferrer">cotisations salariales (service-public.fr)</a>. Données extraites le {sim.meta.extrait_le}.</p>
      </div>
    </Card>
  );
}

function DetailCalcul({ argent }: { argent: MonArgent }) {
  const e = argent.estimation;
  if (!e) return null;
  const ir = e.ir;
  const lignes: [string, number][] = [
    ['Salaires bruts', e.salaires.reduce((a, x) => a + x.brut, 0)],
    ['Cotisations salariales (retraite, chômage…)', -e.salaires.reduce((a, x) => a + x.cotisations, 0)],
    ['CSG déductible', -e.salaires.reduce((a, x) => a + x.csgDeductible, 0)],
    ['Déduction de 10 % pour frais professionnels', -e.abattements.reduce((a, x) => a + x, 0)],
    ['Revenu net imposable', ir.revenuNetImposable],
    [`Impôt au barème (${frParts(ir.parts)} parts)`, ir.impotBrut],
    ...(ir.plafonne ? [['Après plafonnement du quotient familial', ir.impotApresPlafonnement] as [string, number]] : []),
    ...(ir.decote > 0 ? [['Décote', -ir.decote] as [string, number]] : []),
    ['Impôt sur le revenu estimé', ir.impot],
  ];
  return (
    <Card kicker="Détail" title="Le calcul de ton impôt">
      <TableWrap label="Détail du calcul de l’impôt">
        <table className="ui-table">
          <thead><tr><th className="wide">Étape</th><th className="num">€ par an</th></tr></thead>
          <tbody>
            {lignes.map(([l, v]) => <tr key={l}><td>{l}</td><td className="num tnum">{v < 0 ? '−' : ''}{frNum(Math.abs(v), 0)}</td></tr>)}
          </tbody>
        </table>
      </TableWrap>
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        Barème par tranches : {BAREME_2026.taux.map((t) => `${frNum(t * 100, 0)} %`).join(', ')}. Impôt non recouvré sous {BAREME_2026.seuil_recouvrement} €. Non pris en compte : autres revenus, réductions et crédits d’impôt (dons, emploi à domicile…), mutuelle d’entreprise.
      </p>
    </Card>
  );
}

export function MonArgentView({ sim, argent, mode }: { sim: Simulateur; argent: MonArgent; mode: Mode }) {
  const [tout, setTout] = useState(false);
  const base = argent.impot != null && argent.impot > 0 ? argent.impot : 100;
  const exemple = !(argent.impot != null && argent.impot > 0);
  const n = repartir(sim, base).length;
  const d = base < 1000 ? 2 : 0;
  if (mode === 'simple') {
    return (
      <div className="ui-stack">
        {argent.impot === 0 && <Callout>Avec 0 € d’impôt sur le revenu, rien n’est réparti ici. Tu finances quand même l’État par la TVA et d’autres taxes, non estimées sur ce site.</Callout>}
        <Card kicker="Mission par mission" title={exemple ? 'Où vont 100 € d’impôt' : `Où vont tes ${frNum(base, 0)} €`} desc={`${n} missions du budget général de l’État 2026, de la plus grosse à la plus petite.`}>
          <Barres sim={sim} base={base} max={tout ? undefined : 10} />
          <div style={{ marginTop: 'var(--sp-4)' }}>
            <Button onClick={() => setTout((v) => !v)} aria-expanded={tout}>{tout ? 'Afficher les 10 premières' : `Afficher les ${n - 10} autres missions`}</Button>
          </div>
        </Card>
        <Methode sim={sim} />
      </div>
    );
  }
  return (
    <div className="ui-stack">
      <Card kicker="Tableau complet" title={exemple ? 'Répartition de 100 € d’impôt' : `Répartition de tes ${frNum(base, 0)} €`} desc={`${sim.budget.loi}, état B, crédits de paiement.`}>
        <TableWrap label="Répartition par mission" tall>
          <table className="ui-table">
            <thead><tr><th className="wide">Mission (nom officiel)</th><th className="num">Crédits 2026 (Md€)</th><th className="num">Part</th><th className="num">Ta part (€)</th></tr></thead>
            <tbody>
              {repartir(sim, base).map((m) => (
                <tr key={m.nom}><td>{m.nom}</td><td className="num tnum">{frNum(m.cp / 1e9, 2)}</td><td className="num tnum">{frNum(m.part * 100, 2)} %</td><td className="num tnum"><strong>{frNum(m.montant, d)}</strong></td></tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>
      <DetailCalcul argent={argent} />
      <Methode sim={sim} />
    </div>
  );
}
