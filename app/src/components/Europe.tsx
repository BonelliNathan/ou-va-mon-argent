// Page /europe/ : ce que la France verse à l’Union européenne, ce qui revient en France, le solde.
// Tous les chiffres viennent de data/europe/europe.json (Jaune budgétaire PLF 2027, pages citées) ; la population de simulateur.json (Insee).
import { useState } from 'react';
import { href } from '../App';
import { frNum } from '../lib/format';
import type { Simulateur } from '../lib/budget';
import { useNarrow } from '../hooks/useNarrow';
import { Annote, Callout, Card, ChartFrame, Metric, MetricPrimary, Metrics, Sheet, Terme } from '../ui';
import { Barres, graduations } from '../ui/Barres';
import { LIGNES_VISIBLES, libelleAutres, soitParHabitant, topEtAutres } from '../lib/topEtAutres';
import europe from '../data/europe.json';

const NB = '\u00a0';
const JAUNE = europe.meta.source_url;
const F = europe.france_2025;
const md = (meur: number, d = 1) => frNum(meur / 1000, d);

/** Lien vers la source, avec la page du PDF. */
function Src({ page }: { page: string | number }) {
  return <a href={`${JAUNE}#page=${String(page).split(' ')[0]}`} target="_blank" rel="noreferrer">Jaune budgétaire PLF 2027, p.{NB}{page}</a>;
}

const POSTES: Record<string, { nom: string; detail: string }> = {
  agriculture: { nom: 'Agriculture (PAC)', detail: 'Aides directes aux agriculteurs et développement rural, financés par la politique agricole commune (PAC). Le texte du Jaune parle de 9,4 Md€, « près de 57 % » des retours (p. 64).' },
  competitivite: { nom: 'Compétitivité', detail: 'Recherche (Horizon Europe), infrastructures, espace, numérique : des programmes souvent versés directement à des entreprises, laboratoires ou collectivités.' },
  cohesion: { nom: 'Cohésion', detail: 'Fonds européens de développement régional (FEDER) et Fonds social européen (FSE+) : investissements dans les régions, emploi, formation.' },
  internes: { nom: 'Politiques internes', detail: 'Rubrique « Résilience et valeurs » hors relance : Erasmus+, santé, culture, protection civile…' },
  admin: { nom: 'Dépenses administratives', detail: 'Dépenses de fonctionnement des institutions européennes situées en France (Parlement européen à Strasbourg, par exemple).' },
  frontieres: { nom: 'Frontières et migrations', detail: 'Fonds européens pour l’asile, la migration et la gestion des frontières.' },
  defense: { nom: 'Sécurité et défense', detail: 'Fonds européen de la défense, mobilité militaire, sécurité intérieure.' },
  speciaux: { nom: 'Instruments spéciaux', detail: 'Réserves mobilisées en cas d’imprévu (catastrophes, urgences), hors plafonds des rubriques.' },
  exterieure: { nom: 'Action extérieure', detail: 'Dépenses de l’action extérieure de l’UE exécutées en France.' },
};

export function Europe({ sim }: { sim: Simulateur | null }) {
  const pop = sim?.population.valeur ?? null;
  const versé = F.contribution_nette_meur;
  const revient = F.retours_meur;
  const solde = revient - versé; // = solde comptable (−9 474 M€)
  const parHab = (meur: number) => (pop ? (meur * 1e6) / pop : null);
  const ph = (meur: number) => { const v = parHab(meur); return v == null ? '—' : `${frNum(v, 0)}${NB}€`; };
  const phSigne = (meur: number) => { const v = parHab(meur); return v == null ? '—' : `${v < 0 ? '−' : ''}${frNum(Math.abs(v), 0)}${NB}€`; };
  const postes = [...europe.retours_par_rubrique_2025_meur].sort((a, b) => b.meur - a.meur);

  return (
    <>
      <section className="ui-hero">
        <div className="ui-container">
          <div className="ui-hero__grid">
            <div className="ui-hero__text">
              <p className="ui-hero__meta">France et Union européenne, 2025, Jaune budgétaire PLF 2027</p>
              <h1>Combien la France verse-t-elle à l’Europe, et que reçoit-elle{NB}?</h1>
              <p className="ui-hero__lead">
                En 2025, la France a versé <strong>{md(versé)}{NB}Md€</strong> au budget de l’Union européenne, et l’UE a dépensé <strong>{md(revient)}{NB}Md€</strong> en France.
                La France a donc versé <Annote>{md(-solde)}{NB}Md€ de plus</Annote> qu’elle n’a reçu{NB}: c’est le 2<sup>e</sup>{NB}pays contributeur net de l’UE.
              </p>
              {pop && (
                <p className="ui-hero__lead">
                  Par habitant, cela fait <strong>{ph(versé)}</strong> versés au budget de l’UE et un solde net de <strong>{phSigne(solde)}</strong> (population Insee). L’UE a dépensé <strong>{frNum(F.retours_par_habitant_eur, 0)}{NB}€</strong> par habitant en France ({F.retours_par_habitant_rang}e rang).
                </p>
              )}
              <p className="ui-hero__src">
                <span>Source{NB}: <a href={JAUNE} target="_blank" rel="noreferrer">annexe «{NB}Relations financières avec l’Union européenne{NB}» au projet de loi de finances pour 2027</a> (p.{NB}63, 64, 157, 158){sim ? <>, <a href={sim.population.source_url}>{sim.population.source}</a></> : null}.</span>{' '}
                <span>Fiabilité{NB}: vérifié, chaque chiffre relu dans le document.</span>
                <span> Les députés européens élus en France : <a href={href('/eurodeputes/')}>salaire, moyens et votes</a>.</span>
              </p>
            </div>
            <div className="ui-hero__metrics">
              <Metrics title="Ticket : France et UE" sub="Année 2025, hors plan de relance" source="Source : annexe « Relations financières avec l’UE », PLF 2027, Insee">
                <MetricPrimary label="Solde net de la France (méthode comptable)" value={solde / 1000} decimals={1} unit="Md€" hint={<>2e contributeur net, derrière l’Allemagne. Autre méthode{NB}: {frNum(F.solde_commission_texte_md, 1)}{NB}Md€ (p.{NB}157–158)</>} />
                <Metric label="Versé à l’UE" display={md(versé)} unit="Md€" hint="Contribution nette 2025, droits de douane inclus (p. 158)" />
                <Metric label="Revenu en France" display={md(revient)} unit="Md€" hint={`${F.retours_par_habitant_rang}e rang, ${frNum(F.retours_par_habitant_eur, 0)} € par habitant selon le Jaune (p. 64)`} />
                {pop && <Metric label="Ta part versée" display={ph(versé)} hint={<>Contribution nette 2025 / {frNum(pop / 1e6, 1)}{NB}millions d’habitants (Insee)</>} />}
                {pop && <Metric label="Ta part du solde" display={phSigne(solde)} hint="Solde comptable 2025 divisé par le nombre d’habitants (Insee)" />}
                <Metric label="Relance" display={`${frNum(europe.plan_relance.percu_md, 1)} / ${frNum(europe.plan_relance.enveloppe_md, 1)}`} unit="Md€" hint="Subventions perçues depuis 2021 sur 40,3 Md€ prévus, financées par un emprunt commun (p. 89)" />
              </Metrics>
            </div>
          </div>
        </div>
      </section>

      <div className="ui-container ui-stack" style={{ paddingBottom: 'var(--sp-10)' }}>
        <Retours postes={postes} total={revient} population={pop} />

        <Card kicker="Méthode" title="Pourquoi deux soldes, et deux contributions ?" id="methode-europe">
          <div className="ui-prose ui-prose--europe">
            <h3>Deux façons de compter ce que la France verse</h3>
            <ul>
              <li><strong>Le <Terme t="PSR-UE">PSR-UE</Terme></strong> est la ligne du budget de l’État qui paie l’UE{NB}: <strong>{md(europe.psr_ue.lfi_2026_meur)}{NB}Md€ votés pour 2026</strong>. Depuis 2010, il ne comprend plus les droits de douane perçus en France pour l’UE (<Src page={europe.psr_ue.definition_page} />).</li>
              <li><strong>La contribution nette</strong> ajoute ces droits de douane (moins les frais de perception gardés par la France){NB}: <strong>{md(versé)}{NB}Md€ en 2025</strong>, selon les rapports financiers de la Commission (<Src page={F.contribution_nette_page} />). C’est elle qui sert au calcul du solde, donc c’est elle qui est sur le ticket.</li>
            </ul>
            <h3>Deux façons de calculer le solde net</h3>
            <ul>
              <li><strong>Méthode comptable{NB}: {frNum(F.solde_comptable_texte_md, 1)}{NB}Md€</strong> ({frNum(F.solde_comptable_pct_rnb, 2)}{NB}% du revenu national brut). Simple différence entre tout ce que la France verse et tout ce que l’UE dépense en France, dépenses administratives comprises.</li>
              <li><strong>Méthode de la Commission{NB}: {frNum(F.solde_commission_texte_md, 1)}{NB}Md€</strong> ({frNum(F.solde_commission_pct_rnb, 2)}{NB}% du revenu national brut). Elle retire les droits de douane de la contribution et les dépenses administratives des dépenses, car elles profitent surtout aux pays qui accueillent les institutions européennes.</li>
            </ul>
            <p>Dans les deux cas, le plan de relance n’est pas compté{NB}: il est financé par un emprunt commun de l’UE, pas par les contributions annuelles (<Src page="156 et 157" />).</p>
            <Callout>
              <strong>Ce que paie le Français.</strong> La contribution à l’UE n’apparaît pas sur ta fiche de paie{NB}: elle est prélevée sur les recettes de l’État avant le budget (le <Terme t="PSR-UE">PSR-UE</Terme>) et financée par l’ensemble des impôts, TVA comprise, plus les droits de douane. «{NB}Ta part{NB}» est une moyenne par habitant, pas un montant payé par chacun.
            </Callout>
          </div>
        </Card>

        <Card kicker="Repères" title="Le budget de l’UE et le plan de relance">
          <ul className="ui-europe__reperes">
            <li>
              <p className="ui-europe__valeur">{frNum(europe.budget_ue_2026_adopte.engagements_md, 1)}{NB}Md€</p>
              <p>de budget de l’UE adopté pour 2026, en engagements ({frNum(europe.budget_ue_2026_adopte.paiements_md, 1)}{NB}Md€ en paiements). <Src page={europe.budget_ue_2026_adopte.page} />.</p>
            </li>
            <li>
              <p className="ui-europe__valeur">{frNum(europe.psr_ue.lfi_2026_meur / 1000, 1)}{NB}Md€</p>
              <p>de <Terme t="PSR-UE">PSR-UE</Terme> votés dans le budget de l’État 2026, hors droits de douane. <Src page="149" />.</p>
            </li>
            <li>
              <p className="ui-europe__valeur">{frNum(europe.plan_relance.percu_md, 1)}{NB}Md€</p>
              <p>de subventions du plan de relance perçues par la France depuis 2021, sur {frNum(europe.plan_relance.enveloppe_md, 1)}{NB}Md€ prévus. Hors solde net. <Src page={europe.plan_relance.page} />.</p>
            </li>
          </ul>
          <p className="ui-hero__src">Voir aussi{NB}: <a href={href('/aide/')}>l’aide de la France à l’étranger</a> et <a href={href('/mon-argent/')}>où va ton impôt</a>.</p>
        </Card>
      </div>
    </>
  );
}

type Poste = { cle: string; libelle: string; meur: number };
/** Ligne du graphique : une politique, ou le regroupement « Autres ». */
type Ligne = { cle: string; nom: string; detail: string; meur: number };
const CLE_AUTRES = 'autres';

/** Les 5 plus grosses politiques, puis « Autres » (somme calculée, politiques additives : leur total est le retour total). */
function lignesDuGraphique(postes: Poste[]): Ligne[] {
  const { principales, autres, sommeAutres } = topEtAutres(postes, LIGNES_VISIBLES, (p) => p.meur);
  const lignes: Ligne[] = principales.map((p) => ({ cle: p.cle, nom: POSTES[p.cle].nom, detail: POSTES[p.cle].detail, meur: p.meur }));
  if (autres.length > 0) lignes.push({ cle: CLE_AUTRES, nom: libelleAutres(autres.length), detail: `Les politiques plus petites, regroupées : ${autres.map((p) => POSTES[p.cle].nom).join(', ')}.`, meur: sommeAutres });
  return lignes;
}

function Retours({ postes, total, population }: { postes: Poste[]; total: number; population: number | null }) {
  const [sel, setSel] = useState<string | null>(null);
  const narrow = useNarrow();
  const lignes = lignesDuGraphique(postes);
  const cur = lignes.find((p) => p.cle === sel) ?? null;
  const parHab = soitParHabitant(total * 1e6, population);
  const pct = (meur: number) => `${frNum((meur / total) * 100, meur / total < 0.01 ? 1 : 0)}${NB}%`;
  const info = (cle: string) => {
    const p = lignes.find((x) => x.cle === cle);
    return p && <><strong>{p.nom}</strong><div className="ui-tooltip__value">{frNum(p.meur, 0)}{NB}M€, {pct(p.meur)} des retours</div><p>{p.detail}</p></>;
  };
  return (
    <Card
      kicker="Retours 2025"
      title="Où va l’argent de l’UE dépensé en France ?"
      desc={<>Répartition des {md(total)}{NB}Md€ dépensés par l’UE en France en 2025, hors plan de relance, par politique. Chaque barre est en millions d’euros (M€). Source{NB}: <Src page={europe.retours_par_rubrique_page} />.</>}
    >
      <ChartFrame
        label="Graphique : dépenses de l’UE en France en 2025, par politique"
        table={{
          caption: 'Retours en France au titre des principales politiques communes, 2025 (M€)',
          head: ['Politique', 'Montant (M€)', 'Part des retours'],
          rows: [...postes.map((p) => [POSTES[p.cle].nom, frNum(p.meur, 0), pct(p.meur)]), ['Total', frNum(total, 0), '100 %']],
        }}
      >
        <Barres
          barres={lignes.map((p) => ({
            cle: p.cle,
            libelle: p.nom,
            valeur: p.meur,
            etiquette: frNum(p.meur, 0),
            couleur: p.cle === CLE_AUTRES ? 'var(--chart-muted)' : 'var(--chart-1)',
            aria: `${p.nom} : ${frNum(p.meur, 0)} millions d’euros, ${pct(p.meur)} des retours. Détail`,
          }))}
          graduations={narrow ? [0, 5000, 10000] : graduations(0, 10000, 4)}
          format={(v) => frNum(v, 0)}
          sel={sel}
          onActiver={(c) => setSel((s) => (s === c ? null : c))}
          info={narrow ? undefined : info}
          largeurLibelle={narrow ? '7.5rem' : '13rem'}
          reserve="3.2em"
        />
      </ChartFrame>
      {parHab && <p className="ui-note tnum">Total : {frNum(total, 0)}{NB}M€, {parHab} (population Insee).</p>}
      {narrow && <p className="ui-note">Touchez une barre : le détail s’affiche en bas de l’écran.</p>}
      {!narrow && (
        <div className="ui-explain-slot">
          {cur ? (
            <div className="ui-explain" role="status">
              <strong>{cur.nom}</strong>
              <div className="tnum">{frNum(cur.meur, 0)}{NB}M€, soit {pct(cur.meur)} des {md(total)}{NB}Md€ revenus en France</div>
              <p>{cur.detail}</p>
            </div>
          ) : <p className="ui-explain-slot__ph">Cliquez une barre pour afficher le détail de la politique.</p>}
        </div>
      )}
      <Sheet open={narrow && !!cur} onClose={() => setSel(null)} label="Détail de la politique touchée">
        {cur && (
          <>
            <strong>{cur.nom}</strong>
            <div className="ui-sheet__value tnum">{frNum(cur.meur, 0)}{NB}M€, {pct(cur.meur)} des retours</div>
            <p>{cur.detail}</p>
          </>
        )}
      </Sheet>
    </Card>
  );
}
