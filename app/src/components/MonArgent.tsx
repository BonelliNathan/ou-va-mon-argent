// Simulateur « Où va mon argent » : saisie (impôt payé ou salaire brut) et répartition selon le budget de l'État.
// Tout est calculé dans le navigateur. Méthode : docs/methode-mon-argent.md.
import { useEffect, useId, useState } from 'react';
import type { Mode } from '../lib/types';
import { frNum, frParts } from '../lib/format';
import { court, HORS_CHAMP, repartir, totalNet, type Simulateur } from '../lib/budget';
import { BAREME_2026 } from '../lib/impot';
import { lireMontant, type MonArgent } from '../hooks/useMonArgent';
import { PROFILS } from '../lib/profils';
import { Button, Callout, Card, Field, TableWrap, Tabs } from '../ui';

const MODES_SAISIE = [
  { value: 'impot' as const, label: 'Je connais mon impôt' },
  { value: 'salaire' as const, label: 'J’indique mon salaire' },
];
const eur = (n: number, d = 0) => `${frNum(n, d)} €`;
const MSG_ERREUR = 'Montant non reconnu : écris un nombre en euros, sans lettres, par exemple 2 340.';

/** Champ de montant : aide reliée par aria-describedby, erreur explicite si la saisie n'est pas un nombre. */
export function Montant({ label, value, onChange, placeholder, hint, big, dataAttr }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; hint?: string; big?: boolean; dataAttr?: string }) {
  const id = useId();
  const invalide = value.trim() !== '' && lireMontant(value) == null;
  const desc = [hint && `${id}-aide`, invalide && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const extra = dataAttr ? { [dataAttr]: true } : {};
  return (
    <Field label={label} grow={big}
      hint={hint && <span id={`${id}-aide`} className="ui-sim__hint">{hint}</span>}
      error={invalide && <p id={`${id}-err`} className="ui-field__error" role="alert">{MSG_ERREUR}</p>}>
      <input className={`ui-input${big ? ' ui-input--big' : ''}`} inputMode="decimal" autoComplete="off" placeholder={placeholder} value={value}
        onChange={(ev) => onChange(ev.target.value)} aria-invalid={invalide || undefined} aria-describedby={desc} {...extra} />
    </Field>
  );
}

/** Partage du résultat : lien avec le seul montant de l'impôt (aucune autre donnée), et impression du ticket. */
function Partage({ impot }: { impot: number }) {
  const [copie, setCopie] = useState(false);
  const lien = () => `${window.location.origin}${import.meta.env.BASE_URL}mon-argent/?impot=${Math.round(impot)}`;
  return (
    <div className="ui-sim__partage">
      <button type="button" className="ui-linkbtn" data-sim-lien onClick={() => {
        navigator.clipboard?.writeText(lien()).then(() => { setCopie(true); window.setTimeout(() => setCopie(false), 2500); }).catch(() => {});
      }}>Copier le lien de mon résultat</button>
      <button type="button" className="ui-linkbtn" data-sim-imprimer onClick={() => window.print()}>Imprimer ou enregistrer en PDF</button>
      <span role="status" className="ui-sim__copie">{copie ? 'Lien copié. Il contient seulement le montant de l’impôt.' : ''}</span>
    </div>
  );
}

export function SimForm({ argent }: { argent: MonArgent }) {
  const { saisie: s, set, memoriser, setMemoriser, effacer, estimation: e } = argent;
  return (
    <form className="ui-sim" onSubmit={(ev) => ev.preventDefault()} aria-label="Calculer où va mon argent">
      <Tabs items={MODES_SAISIE} value={s.mode} onChange={(mode) => set({ mode })} label="Ce que je connais" role="group" variant="brand" dataAttr="data-sim-mode" />
      {(() => {
        const actif = PROFILS.find((pr) => s.mode === 'salaire' && s.situation === pr.situation && s.enfants === pr.enfants && lireMontant(s.brut1) === pr.bruts[0] && (pr.bruts.length < 2 || lireMontant(s.brut2) === pr.bruts[1]));
        return (
          <div className="ui-sim__profils" role="group" aria-labelledby="sim-profils">
            <span id="sim-profils" className="ui-sim__profils-titre">Pas d’idée ? Essaie avec un profil :</span>
            {PROFILS.map((pr) => (
              <button key={pr.id} type="button" className="ui-btn ui-btn--secondary ui-btn--sm" data-sim-profil={pr.id} aria-pressed={actif?.id === pr.id}
                onClick={() => set({ mode: 'salaire', situation: pr.situation, enfants: pr.enfants, parentIsole: false, brut1: String(pr.bruts[0]).replace('.', ','), brut2: pr.bruts[1] != null ? String(pr.bruts[1]) : '' })}>
                {pr.label}
              </button>
            ))}
            <p className="ui-sim__profils-detail">{actif ? `${actif.detail}.` : '\u00a0'}</p>
          </div>
        );
      })()}
      {s.mode === 'impot' ? (
        <div className="ui-sim__row">
          <Montant label="Mon impôt sur le revenu de l’année (€)" big value={s.impot} onChange={(v) => set({ impot: v })} placeholder="ex. 2 340"
            hint="Le montant « impôt sur le revenu net » de ton avis d’impôt." dataAttr="data-sim-impot" />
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
            <Montant label={s.situation === 'couple' ? 'Salaire brut annuel, toi (€)' : 'Salaire brut annuel (€)'} value={s.brut1} onChange={(v) => set({ brut1: v })} placeholder="ex. 36 000"
              hint="Brut annuel, avant cotisations (bulletin de paie de décembre, cumul annuel)." dataAttr="data-sim-brut" />
            {s.situation === 'couple' && (
              <Montant label="Salaire brut annuel, conjoint (€)" value={s.brut2} onChange={(v) => set({ brut2: v })} placeholder="ex. 30 000" />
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
      {argent.impot != null && argent.impot > 0 && (
        <a className="ui-btn ui-btn--primary ui-sim__voir" href="#ton-ticket" data-sim-voir onClick={(ev) => {
          ev.preventDefault();
          const t = document.getElementById('ton-ticket');
          if (!t) return;
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          t.focus({ preventScroll: true });
        }}>Voir où vont mes {eur(argent.impot)}</a>
      )}
      {argent.impot != null && argent.impot > 0 && <Partage impot={argent.impot} />}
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
        <table className="ui-table"><caption className="sr-only">Le calcul de ton impôt, étape par étape</caption>
          <thead><tr><th scope="col" className="wide">Étape</th><th scope="col" className="num">€ par an</th></tr></thead>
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
  const annonce = <Annonce sim={sim} impot={argent.impot} />;
  if (mode === 'simple') {
    return (
      <div className="ui-stack">
        {annonce}
        {argent.impot === 0 && <Callout>Avec 0 € d’impôt sur le revenu, rien n’est réparti ici. Tu finances quand même l’État par la TVA et d’autres taxes, non estimées sur ce site.</Callout>}
        <Card kicker="Mission par mission" title={exemple ? 'Où vont 100 € d’impôt' : `Où vont tes ${frNum(base, 0)} €`} desc={`${n} missions du budget général de l’État 2026, de la plus grosse à la plus petite.`}>
          <Barres sim={sim} base={base} max={tout ? undefined : 10} />
          <div style={{ marginTop: 'var(--sp-4)' }}>
            <Button onClick={() => setTout((v) => !v)} aria-expanded={tout}>{tout ? 'Afficher les 10 premières' : `Afficher les ${n - 10} autres missions`}</Button>
          </div>
        </Card>
        <ToutPublic sim={sim} />
        <Methode sim={sim} />
      </div>
    );
  }
  return (
    <div className="ui-stack">
      {annonce}
      <Card kicker="Tableau complet" title={exemple ? 'Répartition de 100 € d’impôt' : `Répartition de tes ${frNum(base, 0)} €`} desc={`${sim.budget.loi}, état B, crédits de paiement.`}>
        <TableWrap label="Répartition par mission" tall>
          <table className="ui-table"><caption className="sr-only">Répartition par mission du budget général de l’État 2026</caption>
            <thead><tr><th scope="col" className="wide">Mission (nom officiel)</th><th scope="col" className="num">Crédits 2026 (Md€)</th><th scope="col" className="num">Part</th><th scope="col" className="num">Ta part (€)</th></tr></thead>
            <tbody>
              {repartir(sim, base).map((m) => (
                <tr key={m.nom}><td>{m.nom}</td><td className="num tnum">{frNum(m.cp / 1e9, 2)}</td><td className="num tnum">{frNum(m.part * 100, 2)} %</td><td className="num tnum"><strong>{frNum(m.montant, d)}</strong></td></tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>
      <DetailCalcul argent={argent} />
      <VoteDepense sim={sim} />
      <ToutPublic sim={sim} />
      <Methode sim={sim} />
    </div>
  );
}

/** Libellés simples des fonctions COFOG (le nom officiel reste dans le tableau de l'Insee). */
const FONCTION_SIMPLE: Record<string, string> = {
  GF10: 'retraites, chômage, famille, aides sociales',
  GF07: 'santé (hôpital, soins remboursés)',
  GF01: 'fonctionnement des administrations et intérêts de la dette',
  GF04: 'économie, transports, énergie, emploi',
  GF09: 'école et enseignement supérieur',
};

/** Arrondis à l'euro qui font exactement 100 (méthode du plus fort reste). */
function arrondir100(v: number[]): number[] {
  const t = v.reduce((a, x) => a + x, 0);
  const brut = v.map((x) => (x / t) * 100);
  const r = brut.map(Math.floor);
  const ordre = brut.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]);
  const manque = 100 - r.reduce((a, x) => a + x, 0);
  for (let k = 0; k < manque; k++) r[ordre[k][1]] += 1;
  return r;
}

/** Encart « L'État n'est qu'une partie » : 100 € de dépense publique, par qui et pour quoi (Insee, COFOG). */
function ToutPublic({ sim }: { sim: Simulateur }) {
  const d = sim.depense_publique;
  if (!d) return null;
  const sur100 = (md: number) => (md / d.total_md) * 100;
  const sec = (c: string) => d.secteurs.find((x) => x.code === c)?.md ?? 0;
  const parts = [
    { cle: 'secu', nom: 'Sécurité sociale', md: sec('S1314'), detail: 'retraites, santé, famille' },
    { cle: 'etat', nom: 'État et ses opérateurs', md: sec('S13111') + sec('S13112'), detail: 'le budget de ton ticket en fait partie', ici: true },
    { cle: 'local', nom: 'Collectivités locales', md: sec('S1313'), detail: 'communes, départements, régions' },
  ];
  const top = [...d.fonctions].sort((a, b) => b.md - a.md).slice(0, 5);
  const reste = d.total_md - top.reduce((a, f) => a + f.md, 0);
  const eurosParts = arrondir100(parts.map((p) => p.md));
  const eurosFonctions = arrondir100([...top.map((f) => f.md), reste]);
  return (
    <Card kicker="Vue d’ensemble" title={`L’État n’est qu’une partie : sur 100\u00a0€ de dépense publique en ${d.annee}`}
      desc={`En ${d.annee}, l’ensemble des administrations publiques a dépensé ${frNum(d.total_md, 0)} milliards d’euros. Ton impôt sur le revenu va au budget de l’État. La CSG, les cotisations et les impôts locaux financent surtout le reste.`}>
      <ul className="ui-part" aria-label="Qui dépense, sur 100 € de dépense publique">
        {parts.map((p, i) => (
          <li key={p.cle} className={`ui-part__ligne${p.ici ? ' is-ici' : ''}`}>
            <span className="ui-part__nom">{p.nom}<small>{p.detail}</small></span>
            <span className="ui-part__barre" aria-hidden><i style={{ width: `${sur100(p.md)}%` }} /></span>
            <strong className="ui-part__val tnum">{eurosParts[i]} €</strong>
          </li>
        ))}
      </ul>
      <h3 className="ui-part__titre">À quoi servent ces 100 €</h3>
      <ul className="ui-part__fonctions">
        {top.map((f, i) => <li key={f.code}><strong className="tnum">{eurosFonctions[i]} €</strong> {FONCTION_SIMPLE[f.code] ?? f.nom.toLowerCase()}</li>)}
        <li><strong className="tnum">{eurosFonctions[top.length]} €</strong> le reste (défense, police et justice, logement, culture, environnement)</li>
      </ul>
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        Montants arrondis à l’euro (leur somme fait 100 €). Dépenses « consolidées » : l’argent versé d’une administration à une autre n’est compté qu’une fois. Comptabilité nationale : le total de l’État n’est pas exactement celui de la loi de finances utilisée par le ticket.
        Source : <a href={d.source_url}>{d.source}</a> (classement international des dépenses par fonction, dit COFOG).
      </p>
    </Card>
  );
}

/** Voté ou dépensé ? Dernière année close (2025) : crédits votés en LFI et dépenses constatées (PLRG 2025). */
function VoteDepense({ sim }: { sim: Simulateur }) {
  const e = sim.execution_2025;
  if (!e) return null;
  const lignes = e.missions.filter((m) => m.nom !== HORS_CHAMP);
  const tv = lignes.reduce((a, m) => a + m.vote, 0);
  const td = lignes.reduce((a, m) => a + m.depense, 0);
  const ecart = (v: number, d: number) => (v > 0 ? `${d >= v ? '+' : '−'}${frNum(Math.abs((d / v - 1) * 100), 1)} %` : 'non voté');
  return (
    <Card kicker="Voté ou dépensé ?" title="En 2025, l’État a-t-il dépensé ce qui était voté ?"
      desc={`Le budget voté est une prévision. En 2025, hors remboursements d’impôts, ${frNum(tv / 1e9, 1)} Md€ étaient votés et ${frNum(td / 1e9, 1)} Md€ ont été dépensés (${ecart(tv, td)}). Les chiffres de 2026 ne seront connus qu’au printemps 2027.`}>
      <TableWrap label="Crédits votés et dépenses constatées en 2025, par mission" tall>
        <table className="ui-table"><caption className="sr-only">Budget général de l’État 2025 : voté en loi de finances initiale et dépensé, par mission</caption>
          <thead><tr><th scope="col" className="wide">Mission (nom officiel)</th><th scope="col" className="num">Écart</th><th scope="col" className="num">Dépensé 2025 (Md€)</th><th scope="col" className="num">Voté 2025 (Md€)</th></tr></thead>
          <tbody>
            {lignes.map((m) => (
              <tr key={m.nom}><td>{m.nom}</td><td className="num tnum"><strong>{ecart(m.vote, m.depense)}</strong></td><td className="num tnum">{frNum(m.depense / 1e9, 2)}</td><td className="num tnum">{frNum(m.vote / 1e9, 2)}</td></tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        Source : <a href={e.source_url}>{e.source}</a>. Votés : crédits de la loi de finances initiale 2025. Dépensés : dépenses constatées en fin d’année (après lois rectificatives, reports et annulations). Ce tableau ne change pas le calcul de ta part, qui suit le budget voté pour 2026.
      </p>
    </Card>
  );
}

/** Annonce le résultat aux lecteurs d'écran (WCAG 4.1.3), une fois la saisie stabilisée. */
function Annonce({ sim, impot }: { sim: Simulateur; impot: number | null }) {
  const [texte, setTexte] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (impot == null) { setTexte(''); return; }
      if (impot === 0) { setTexte('Impôt de 0 € : rien n’est réparti.'); return; }
      const [a, b] = repartir(sim, impot);
      setTexte(`Ton impôt : ${eur(impot)}. ${eur(a.montant)} pour la mission ${court(a.nom)}, ${eur(b.montant)} pour la mission ${court(b.nom)}. Détail mission par mission ci-dessous.`);
    }, 600);
    return () => window.clearTimeout(t);
  }, [sim, impot]);
  return <p className="sr-only" role="status" aria-live="polite" data-sim-annonce>{texte}</p>;
}
