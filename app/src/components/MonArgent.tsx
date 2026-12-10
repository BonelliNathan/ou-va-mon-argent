// Simulateur « Où va mon argent » : sections sous le questionnaire (répartition de l'impôt selon le budget de l'État, détail du ticket).
// Tout est calculé dans le navigateur. Méthode : docs/methode-mon-argent.md.
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Mode } from '../lib/types';
import { frNum } from '../lib/format';
import { EcartBudget } from './EcartBudget';
import { court, HORS_CHAMP, repartir, totalNet, type Simulateur } from '../lib/budget';
import { BAREME_2026 } from '../lib/impot';
import { lireMontant, type MonArgent } from '../hooks/useMonArgent';
import { Bulle, Button, Callout, Card, Field, TableWrap, Terme } from '../ui';
import { infoMission, troisPremiers } from '../lib/explications';
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { LIGNES_VISIBLES, libelleAutres, topEtAutres } from '../lib/topEtAutres';

const CLE_AUTRES = 'autres';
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

type LigneBarre = { cle: string; nom: ReactNode; montant: number; part: number };

/** Barres horizontales HTML : une ligne par mission, montant à droite. Replié : les 5 plus grosses, puis « Autres » (somme calculée). */
function Barres({ sim, base, replie }: { sim: Simulateur; base: number; replie: boolean }) {
  const parts = repartir(sim, base);
  const { principales, autres, sommeAutres } = topEtAutres(parts, replie ? LIGNES_VISIBLES : parts.length, (m) => m.montant);
  const lignes: LigneBarre[] = principales.map((m) => ({ cle: m.nom, nom: <Bulle contenu={<InfoMission sim={sim} nom={m.nom} />}>{court(m.nom)}</Bulle>, montant: m.montant, part: m.part }));
  if (autres.length > 0) lignes.push({ cle: CLE_AUTRES, nom: libelleAutres(autres.length, 'missions'), montant: sommeAutres, part: autres.reduce((somme, m) => somme + m.part, 0) });
  const d = base < 1000 ? 2 : 0;
  const top = Math.max(...lignes.map((m) => m.part));
  return (
    <ol className="ui-parts">
      {lignes.map((m) => (
        <li key={m.cle} className="ui-parts__row">
          <span className="ui-parts__name">{m.nom}</span>
          <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${(m.part / top) * 100}%`, ...(m.cle === CLE_AUTRES ? { background: 'var(--chart-muted)' } : {}) }} /></span>
          <span className="ui-parts__val tnum">{eur(m.montant, d)}</span>
          <span className="ui-parts__pct tnum">{frNum(m.part * 100, 1)} %</span>
        </li>
      ))}
    </ol>
  );
}

/** Contenu propre à chaque mission : ce que c'est, ce que ça finance, rang et évolution. */
function InfoMission({ sim, nom }: { sim: Simulateur; nom: string }) {
  const i = infoMission(sim, nom);
  return (
    <>
      <strong>{nom}</strong><br />
      {i.cest} {i.finance}
      <br /><span className="tnum">{i.montantMd} Md€ de crédits de paiement en 2026, soit {i.partPct} % du budget général ({i.rang}).</span>
      {i.evolution && <><br />{i.evolution}</>}
    </>
  );
}

function Methode({ sim }: { sim: Simulateur }) {
  const net = totalNet(sim);
  return (
    <Card kicker="Méthode" title="Comment ta part est calculée">
      <div className="ui-prose">
        <p>Chaque euro d’impôt est réparti comme les {frNum(net / 1e9, 1)} milliards d’euros de dépenses du budget général voté pour 2026 (crédits de paiement de l’état B de la loi de finances), hors remboursements et dégrèvements d’impôts.</p>
        <p><EcartBudget /></p>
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

const GROUPE_NOM: Record<string, string> = { travail: 'Travail', conso: 'Consommation', patrimoine: 'Patrimoine', employeur: 'Employeur' };

/** Détail ligne par ligne du ticket complet, avec la source de chaque ligne. */
function DetailCalcul({ argent }: { argent: MonArgent }) {
  if (argent.impot == null) return null;
  const { res, resolution } = argent;
  const lignes = res.lignes.filter((l) => Math.round(l.montant) !== 0);
  return (
    <Card kicker="Détail" title="Ton ticket ligne par ligne" desc="Montants annuels. « Moyenne » : réponse « Je ne sais pas », question pas encore vue, ou consommation répartie selon la moyenne nationale (Insee 2025).">
      <TableWrap label="Détail du ticket">
        <table className="ui-table"><caption className="sr-only">Ce que tu paies, ligne par ligne, avec les sources</caption>
          <thead><tr><th scope="col">Bloc</th><th scope="col" className="wide">Ligne</th><th scope="col" className="num">€ par an</th><th scope="col">Base</th><th scope="col">Source</th></tr></thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.id}><td>{GROUPE_NOM[l.groupe]}</td><td>{l.label}</td><td className="num tnum">{frNum(l.montant, 0)}</td>
                <td>{l.modele || l.depend.some((d) => resolution.estimes.has(d)) ? 'moyenne' : 'ta réponse'}</td>
                <td><a href={l.sourceUrl} target="_blank" rel="noreferrer">{l.source}</a></td></tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        Revenu disponible estimé : {frNum(res.revenuDisponible, 0)} €. Consommation estimée : {frNum(res.consommation, 0)} € (taux d’épargne {frNum(res.tauxEpargne * 100, 1)} %{res.consoPlafonnee ? ', plafonnée au revenu disponible' : ''}). Barème de l’impôt : {BAREME_2026.taux.map((t) => `${frNum(t * 100, 0)} %`).join(', ')}.
      </p>
    </Card>
  );
}

export function MonArgentView({ sim, argent, mode }: { sim: Simulateur; argent: MonArgent; mode: Mode }) {
  const [tout, setTout] = useState(false);
  const base = argent.impot != null && argent.impot > 0 ? argent.impot : 100;
  const exemple = !(argent.impot != null && argent.impot > 0);
  const nbRegroupees = topEtAutres(repartir(sim, base), LIGNES_VISIBLES, (m) => m.montant).autres.length;
  const d = base < 1000 ? 2 : 0;
  const annonce = <Annonce sim={sim} impot={argent.impot} />;
  const cle3 = troisPremiers(sim, base);
  if (mode === 'simple') {
    return (
      <div className="ui-stack">
        {annonce}
        {argent.impot === 0 && <Callout>Avec 0 € d’impôt sur le revenu, rien n’est réparti mission par mission. Tu paies quand même {eur(argent.res.totalToi)} par an (cotisations, TVA, taxes) : voir ton ticket.</Callout>}
        <Card id="missions" kicker="Mission par mission" title={`${exemple ? 'Sur 100 € d’impôt' : `Sur tes ${frNum(base, 0)} €`}${cle3[0] ? `, la plus grosse part va à : ${cle3[0].nom}` : ''}`}
          desc={<>La question : à quoi sert l’impôt que je paie ? On répartit ton argent comme le <Terme t="budget général">budget général</Terme> de l’État voté pour 2026, mission par mission (une <Terme t="mission">mission</Terme> est un grand poste : école, défense, justice…). Survole ou touche un nom pour savoir ce qu’il finance.</>}>
          <p className="ui-keymsg"><strong>À retenir :</strong> {cle3.map((t, k) => <span key={t.nom}>{k > 0 ? (k === 2 ? ' et ' : ', ') : ''}{t.nom} ({eur(t.euros, d)})</span>)} sont les trois plus gros postes. Le détail est à la ligne près, de la plus grosse à la plus petite.</p>
          <Barres sim={sim} base={base} replie={!tout} />
          {nbRegroupees > 0 && (
            <div style={{ marginTop: 'var(--sp-4)' }}>
              <Button onClick={() => setTout((v) => !v)} aria-expanded={tout}>{tout ? 'Regrouper les petites missions' : `Voir les ${nbRegroupees} missions regroupées une par une`}</Button>
            </div>
          )}
        </Card>
        <ToutPublic sim={sim} simple />
        <VoteDepense sim={sim} simple />
        <Methode sim={sim} />
      </div>
    );
  }
  return (
    <div className="ui-stack">
      {annonce}
      <Card id="missions" kicker="Tableau complet" title={exemple ? 'Répartition de 100 € d’impôt' : `Répartition de tes ${frNum(base, 0)} €`} desc={`${sim.budget.loi}, état B, crédits de paiement.`}>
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
function ToutPublic({ sim, simple }: { sim: Simulateur; simple?: boolean }) {
  const d = sim.depense_publique;
  if (!d) return null;
  const sur100 = (md: number) => (md / d.total_md) * 100;
  const sec = (c: string) => d.secteurs.find((x) => x.code === c)?.md ?? 0;
  const parts = [
    { cle: 'secu', nom: 'Sécurité sociale', md: sec('S1314'), detail: 'retraites, santé, famille', cest: 'Les caisses de retraite, d’assurance maladie, d’allocations familiales et de chômage. Elle est financée surtout par les cotisations et la CSG, pas par le budget de l’État.' },
    { cle: 'etat', nom: 'État et ses opérateurs', md: sec('S13111') + sec('S13112'), detail: 'le budget de ton ticket en fait partie', ici: true, cest: 'Les ministères et les organismes qui en dépendent (universités, agences). Le budget général, détaillé mission par mission au-dessus, en est le cœur.' },
    { cle: 'local', nom: 'Collectivités locales', md: sec('S1313'), detail: 'communes, départements, régions', cest: 'Les communes, les départements et les régions : écoles primaires, routes locales, aide sociale, transports régionaux. Elles sont financées par les impôts locaux et des dotations de l’État.' },
  ];
  const { principales: top, sommeAutres: reste } = topEtAutres(d.fonctions, LIGNES_VISIBLES, (f) => f.md);
  const eurosParts = arrondir100(parts.map((p) => p.md));
  const eurosFonctions = arrondir100([...top.map((f) => f.md), reste]);
  const noteToutPublic = <>Montants arrondis à l’euro (leur somme fait 100 €). Dépenses « consolidées » : l’argent versé d’une administration à une autre n’est compté qu’une fois. Comptabilité nationale : le total de l’État n’est pas exactement celui de la loi de finances utilisée par le ticket.</>;
  return (
    <Card kicker="Vue d’ensemble" title={`L’État n’est qu’une partie : sur 100\u00a0€ de dépense publique en ${d.annee}`}
      desc={<>La question : l’État dépense-t-il tout l’argent public ? Non, c’est une partie. En {d.annee}, l’ensemble des <Terme t="administrations publiques">administrations publiques</Terme> a dépensé {frNum(d.total_md, 0)} milliards d’euros. Ton impôt sur le revenu va au budget de l’État ; la CSG, les cotisations et les impôts locaux financent surtout la Sécurité sociale et les collectivités. Sur 100 €, voici qui dépense, puis pour quoi.</>}>
      <p className="ui-keymsg"><strong>À retenir :</strong> la Sécurité sociale dépense à elle seule {eurosParts[0]} € sur 100 €, bien plus que l’État.</p>
      <ul className="ui-part" aria-label="Qui dépense, sur 100 € de dépense publique">
        {parts.map((p, i) => (
          <li key={p.cle} className={`ui-part__ligne${p.ici ? ' is-ici' : ''}`}>
            <span className="ui-part__nom"><Bulle contenu={<>{p.cest} <span className="tnum">{frNum(p.md, 0)} Md€ en {d.annee}, soit {frNum(sur100(p.md), 1)} % de la dépense publique.</span></>}>{p.nom}</Bulle><small>{p.detail}</small></span>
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
      {simple && (
        <CalculPerimetre>
          <p>{noteToutPublic}</p>
        </CalculPerimetre>
      )}
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        {!simple && <>{noteToutPublic} </>}Source : <a href={d.source_url}>{d.source}</a> (classement international des dépenses par fonction, dit COFOG).
      </p>
    </Card>
  );
}

/** Voté ou dépensé ? Dernière année close (2025) : crédits votés en LFI et dépenses constatées (PLRG 2025). */
function VoteDepense({ sim, simple }: { sim: Simulateur; simple?: boolean }) {
  const e = sim.execution_2025;
  if (!e) return null;
  const lignes = e.missions.filter((m) => m.nom !== HORS_CHAMP);
  const tv = lignes.reduce((a, m) => a + m.vote, 0);
  const td = lignes.reduce((a, m) => a + m.depense, 0);
  const ecart = (v: number, d: number) => (v > 0 ? `${d >= v ? '+' : '−'}${frNum(Math.abs((d / v - 1) * 100), 1)} %` : 'non voté');
  const noteVoteDepense = <>Votés : crédits de la loi de finances initiale 2025. Dépensés : dépenses constatées en fin d’année (après lois rectificatives, reports et annulations). Ce tableau ne change pas le calcul de ta part, qui suit le budget voté pour 2026.</>;
  return (
    <Card id="vote-depense" kicker="Voté ou dépensé ?" title="En 2025, l’État a-t-il dépensé ce qui était voté ?"
      desc={simple
        ? <>La question : l’État dépense-t-il ce que le Parlement a voté ? Chaque année, les députés votent des <Terme t="crédits de paiement">crédits</Terme> : ce sont des prévisions et des plafonds. À la fin de l’année, on peut comparer avec ce qui a vraiment été dépensé. Le tableau montre, mission par mission, l’écart de 2025, la dernière année terminée.</>
        : `Le budget voté est une prévision. En 2025, hors remboursements d’impôts, ${frNum(tv / 1e9, 1)} Md€ étaient votés et ${frNum(td / 1e9, 1)} Md€ ont été dépensés (${ecart(tv, td)}). Les chiffres de 2026 ne seront connus qu’au printemps 2027.`}>
      {simple && (
        <p className="ui-keymsg"><strong>À retenir :</strong> en 2025, hors remboursements d’impôts, {frNum(tv / 1e9, 1)} Md€ étaient votés et {frNum(td / 1e9, 1)} Md€ ont été dépensés ({ecart(tv, td)}). L’écart total est faible, mais il cache des missions qui dépensent plus ou moins que prévu. Les chiffres de 2026 ne seront connus qu’au printemps 2027.</p>
      )}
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
      {simple ? (
        <CalculPerimetre>
          <p>{noteVoteDepense}</p>
        </CalculPerimetre>
      ) : null}
      <p className="ui-card__desc" style={{ marginTop: 'var(--sp-3)' }}>
        Source : <a href={e.source_url}>{e.source}</a>.{!simple && <> {noteVoteDepense}</>}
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
