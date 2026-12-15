// Page « Retraites » : poids des retraites, lien avec la dette, cotisants par retraité, systèmes étrangers, bourse et simulateur.
// Chiffres : src/data/retraites.json (data/retraites/build_retraites.py : COR juin 2026, Cour des comptes, Compte général de l'État,
// Eurostat, OCDE, série de R. Shiller). Aucun chiffre ni aucune année n'est écrit ici : tout est lu dans le fichier.
import { href } from '../App';
import { frNum } from '../lib/format';
import { Card, TableWrap, Terme } from '../ui';
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { Essentiel } from '../ui/Essentiel';
import { CourbeBourse, CourbesCotisants, moisAnnee } from './RetraitesCourbes';
import { RetraitesSim } from './RetraitesSim';
import data from '../data/retraites.json';

const NB = '\u00a0';
const md = (v: number, d = 1) => frNum(v, d) + NB + 'Md€';
const pct = (v: number, d = 1) => frNum(v, d) + NB + '%';
const { poids, solde, cour_des_comptes: cdc, engagements_fonctionnaires_etat: eng, systemes_mixtes: sys, bourse } = data;
const maastricht = eng.dette_maastricht_distincte;
const horizon = data.ratio_cotisants_retraites.serie.at(-1)!.annee;
/** Ratio cotisants / retraités d'une année repère. */
const jalon = (annee: number) => data.ratio_cotisants_retraites.jalons[String(annee) as keyof typeof data.ratio_cotisants_retraites.jalons];
const NOMS_PAYS: Record<string, string> = { FR: 'France', NL: 'Pays-Bas', SE: 'Suède', CH: 'Suisse' };

/** Montants datés lus dans les clés « deficit_AAAA_md » de la Cour des comptes. */
const deficitsCour = Object.entries(cdc).flatMap(([k, v]) => {
  const m = k.match(/^deficit_(\d{4})_md$/);
  return m && typeof v === 'number' ? [{ annee: Number(m[1]), md: v }] : [];
});
const cnracl = Object.entries(cdc).flatMap(([k, v]) => {
  const m = k.match(/^cnracl_(\d{4})_md$/);
  return m && typeof v === 'number' ? [{ annee: Number(m[1]), md: v }] : [];
})[0];
/** Note du périmètre OCDE propre à la Suède (âge de la pension de garantie / pension liée aux revenus). */
const noteSuede = sys.perimetre.match(/\((Suède[^)]*)\)/)?.[1];

function Source({ nom, url, children }: { nom: string; url: string; children?: React.ReactNode }) {
  return <p className="ui-hero__src">Source : <a href={url}>{nom}</a>.{children && <> {children}</>}</p>;
}

function BlocPoids() {
  return (
    <Card id="poids" kicker="Combien ça coûte" title={md(poids.depenses_md) + ' de retraites versées en ' + poids.annee}
      desc={<>Les retraites sont la plus grosse dépense publique. En France, elles fonctionnent surtout par <Terme t="répartition">répartition</Terme> : les cotisations des actifs paient les pensions des retraités de la même année.</>}>
      <ul className="ui-recap__liste">
        <li><strong>{md(poids.depenses_md)}</strong> versés en {poids.annee}, tous régimes obligatoires.</li>
        <li><strong>{pct(poids.pct_pib)}</strong> du <Terme t="PIB">PIB</Terme> : la richesse produite en un an.</li>
        <li><strong>{pct(poids.pct_depenses_publiques)}</strong> des <Terme t="dépenses publiques">dépenses publiques</Terme>.</li>
      </ul>
      <p className="ui-keymsg"><strong>Et toi ?</strong> Le <a href={href('/mon-argent/')}>simulateur « Calculer ma part »</a> montre ce que tu cotises pour la retraite sur ta fiche de paie, et le simulateur en bas de cette page montre ce que ces cotisations représentent sur une carrière.</p>
      <Source nom={poids.source} url={poids.source_url}>Périmètre : {poids.perimetre}</Source>
    </Card>
  );
}

function BlocDette() {
  const [legislation, eec] = solde.conventions_2070;
  return (
    <Card id="dette" kicker="Retraites et dette" title="Trois façons de lire le lien entre retraites et dette"
      desc={<>« Le déficit des retraites » n’a pas un seul chiffre : il dépend de qui compte, de la façon de compter les régimes des fonctionnaires, et de ce qu’on appelle une dette. Voici trois lectures officielles, côte à côte.</>}>
      <div className="ui-grid ret-lectures">
        <article className="ret-lecture">
          <h3>1. Le déficit de chaque année</h3>
          <p>Selon le <Terme t="COR">COR</Terme>, le système a un <Terme t="solde">solde</Terme> de <strong>{md(solde.solde_2025_md)}</strong> en {solde.annee} ({pct(solde.solde_2025_pct_pib)} du PIB).</p>
          <p>Selon la Cour des comptes, avec son propre calcul : {deficitsCour.map((d, i) => <span key={d.annee}>{i ? ', ' : ''}<strong>{md(d.md, 1)}</strong> en {d.annee}</span>)}, en euros de {cdc.annee - 1} (hors inflation).{cnracl && <> Le régime des fonctionnaires territoriaux et hospitaliers (CNRACL) pèserait {md(cnracl.md, 0)} en {cnracl.annee}.</>}</p>
          <Source nom={solde.source} url={solde.source_url} />
          <Source nom={cdc.source} url={cdc.source_url} />
        </article>
        <article className="ret-lecture">
          <h3>2. La convention de calcul</h3>
          <p>L’État paie les pensions de ses fonctionnaires. Selon la façon de compter sa contribution, le déficit des retraites en {horizon} change :</p>
          <ul>
            <li><strong>{pct(legislation.solde_pct_pib)} du PIB</strong> : {legislation.nom.toLowerCase()}. {legislation.lecture}</li>
            <li><strong>{pct(eec.solde_pct_pib)} du PIB</strong> : {eec.nom.replace('Convention EEC', 'convention EEC')}. {eec.lecture}</li>
          </ul>
          <blockquote className="ret-citation">« {cdc.conventions_citation} » <cite>Cour des comptes</cite></blockquote>
          <p className="ui-hero__src">Source : {solde.source_conventions}.</p>
        </article>
        <article className="ret-lecture">
          <h3>3. Les pensions déjà promises</h3>
          <p>L’État devra verser à ses fonctionnaires et militaires les pensions qu’ils ont déjà acquises. Fin {eng.annee}, leur valeur actuelle est de <strong>{md(eng.engagements_md)}</strong> (contre {md(eng.engagements_md_2024)} un an plus tôt).</p>
          <p>Ce sont des <Terme t="engagements hors bilan">engagements hors bilan</Terme>, pas de la dette : ils ne sont pas comptés dans la dette publique ({md(maastricht.md)}, {pct(maastricht.pct_pib)} du PIB fin {maastricht.periode.slice(0, 4)}). Leur montant dépend du <Terme t="taux d’actualisation">taux d’actualisation</Terme> ({pct(eng.taux_actualisation_pct_2025, 2)} contre {pct(eng.taux_actualisation_pct_2024, 2)}) : {eng.explication_variation.charAt(0).toLowerCase() + eng.explication_variation.slice(1)}</p>
          <Source nom={eng.source} url={eng.source_url} />
          <Source nom={maastricht.source} url={maastricht.source_url} />
        </article>
      </div>
    </Card>
  );
}

function BlocCotisants() {
  const j = Object.entries(data.ratio_cotisants_retraites.jalons);
  const p = data.pension_relative;
  return (
    <Card id="cotisants" kicker="Demain" title="De moins en moins de cotisants pour un retraité"
      desc={<>En répartition, l’équilibre dépend du nombre de personnes qui cotisent pour chaque retraité. Ce nombre baisse : {j.map(([a, v], i) => <span key={a}>{i ? ' → ' : ''}<strong>{frNum(v, 2)}</strong> en {a}</span>)}. Dans les projections du COR, la pension moyenne passe de {pct(p.pct_2025)} à {pct(p.pct_2070)} du revenu d’activité moyen d’ici {horizon}. Déplace le curseur pour lire une année.</>}>
      <CourbesCotisants />
      <Source nom={data.ratio_cotisants_retraites.source} url={data.ratio_cotisants_retraites.source_url}>Périmètre : {data.ratio_cotisants_retraites.perimetre}</Source>
    </Card>
  );
}

type Pays = (typeof sys.pays)[number];
const LIGNES: [string, React.ReactNode, (p: Pays) => string][] = [
  ['tr', <><Terme t="taux de remplacement">Taux de remplacement</Terme> net</>, (p) => pct(p.taux_remplacement_net_salaire_moyen_pct, 0)],
  ['pub', 'Part publique (brut)', (p) => pct(p.taux_remplacement_brut_public_pct, 0)],
  ['priv', 'Part privée obligatoire (brut)', (p) => pct(p.taux_remplacement_brut_prive_obligatoire_pct, 0)],
  ['actifs', 'Fonds de retraite, en % du PIB', (p) => frNum(p.actifs_fonds_de_pension_pct_pib, 0)],
  ['age', 'Âge normal de départ', (p) => frNum(p.age_normal_2024, Number.isInteger(p.age_normal_2024) ? 0 : 1) + (p.code === 'SE' ? '*' : '')],
];

function BlocSystemes() {
  return (
    <Card id="systemes" kicker="Ailleurs" title="Répartition, capitalisation ou les deux"
      desc={<>En <Terme t="répartition">répartition</Terme>, les actifs paient les retraités d’aujourd’hui. En <Terme t="capitalisation">capitalisation</Terme>, chacun épargne et place l’argent pour sa propre retraite. Beaucoup de pays mélangent les deux. Comparaison de l’OCDE pour un salarié au salaire moyen, carrière complète.</>}>
      <TableWrap label="Comparaison de quatre systèmes de retraite (OCDE)">
        <table className="ui-table ui-table--compact ret-pays">
          <caption>Systèmes de retraite comparés, {sys.annee}</caption>
          <thead><tr><th scope="col">Indicateur</th>{sys.pays.map((p) => <th key={p.code} scope="col" className="num">{NOMS_PAYS[p.code] ?? p.pays}</th>)}</tr></thead>
          <tbody>{LIGNES.map(([cle, libelle, val]) => <tr key={cle}><th scope="row">{libelle}</th>{sys.pays.map((p) => <td key={p.code} className="num tnum">{val(p)}</td>)}</tr>)}</tbody>
        </table>
      </TableWrap>
      {noteSuede && <p className="ui-hero__src">* {noteSuede}.</p>}
      <p className="ret-mention">Passer d’un système à l’autre prend des décennies, car les pensions déjà promises continuent d’être versées pendant la transition.</p>
      <Source nom={sys.source} url={sys.source_url}>Périmètre : {sys.perimetre}</Source>
    </Card>
  );
}

function BlocBourse() {
  const c = bourse.courbe_base_100;
  return (
    <Card id="bourse" kicker="La capitalisation dans le temps" title={'La bourse américaine de ' + c.debut.slice(0, 4) + ' à ' + c.fin.slice(0, 4)}
      desc={<>Une retraite par capitalisation dépend de la bourse sur plusieurs décennies. Voici l’évolution réelle des actions américaines (S&amp;P 500), dividendes réinvestis et après inflation américaine, avant frais, impôts et change. Sur la période, le <Terme t="rendement réel">rendement réel</Terme> moyen est de {pct(c.rendement_reel_annualise_pct, 1)} par an, avec quatre krachs repérés sur la courbe.</>}>
      <CourbeBourse />
      <p className="ui-keymsg">Les performances passées de la bourse ne garantissent pas les résultats futurs.</p>
      <Source nom={bourse.source} url={bourse.source_url}>Périmètre : {bourse.perimetre} Série de {moisAnnee(bourse.debut_serie)} à {moisAnnee(bourse.fin_serie)}.</Source>
    </Card>
  );
}

export function Retraites() {
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Retraites</p>
          <h1>Combien coûtent les retraites, et qui les paie{NB}?</h1>
          <p className="ui-hero__lead">La question : combien coûtent les retraites, quel lien avec la dette, et que changerait une part de capitalisation ? En {poids.annee}, les retraites ont coûté {md(poids.depenses_md)}.</p>
        </div>
      </section>
      <div className="ui-container ui-stack">
        <Essentiel phrases={[
          <>Les retraites coûtent {md(poids.depenses_md)} par an, soit {pct(poids.pct_depenses_publiques)} des dépenses publiques.</>,
          <>Il y a aujourd’hui {frNum(jalon(data.ratio_cotisants_retraites.annee), 2)} cotisants pour un retraité ; le COR en projette {frNum(jalon(horizon), 2)} en {horizon}.</>,
          <>Le déficit des retraites dépend de la façon de compter : trois lectures officielles sont présentées côte à côte.</>,
        ]} />
        <BlocPoids />
        <BlocDette />
        <BlocCotisants />
        <BlocSystemes />
        <BlocBourse />
        <Card id="simulateur" kicker="Et pour toi ?" title="Simulateur : tes cotisations, répartition et capitalisation"
          desc={<>Indique ton salaire et ton âge. Le simulateur calcule tes cotisations retraite, un repère de pension en répartition, et ce qu’aurait donné une part placée en bourse selon trois rendements historiques. Rien n’est envoyé : le calcul se fait dans ton navigateur.</>}>
          <RetraitesSim />
        </Card>
        <div className="ui-prose ui-recap__note">
          <CalculPerimetre>
            <p>Les montants du COR couvrent tous les régimes obligatoires ; ceux de la Cour des comptes suivent son propre calcul et sont en euros constants. Les projections dépendent d’hypothèses (productivité, chômage, fécondité, migrations) détaillées par le COR.</p>
            <p>Les pensions déjà promises aux fonctionnaires de l’État sont une valeur actuelle : elles ne s’additionnent pas à la dette publique.</p>
          </CalculPerimetre>
          <p className="ui-hero__src">Calcul : <code>{data.meta.script}</code>. <a href={href('/ticket-de-la-france/')}>Retour au ticket de la France</a> · <a href={href('/methode/')}>Méthode</a></p>
        </div>
      </div>
    </>
  );
}
