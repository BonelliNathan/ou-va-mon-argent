// Bloc « Ce que coûte la dette chaque année », sous « À qui on doit la dette » (ticket de la France).
// Chiffres : src/data/dette-interets.json (data/dette/build_interets.py ; Eurostat gov_10a_main D.41, budgets de l'État).
import { href } from '../App';
import { frNum } from '../lib/format';
import type { CSSProperties } from 'react';
import { Card, ChartFrame, Terme } from '../ui';
import data from '../data/dette-interets.json';
import { derniereExecution } from '../lib/detteInterets';

const NB = '\u00a0';
const md = (v: number, d = 1) => `${frNum(v, d)}${NB}Md€`;
const pct = (v: number, d = 1) => `${frNum(v, d)}${NB}%`;

type Point = (typeof data.serie)[number];

function dateFr(iso: string): string {
  const [an, mo, j] = iso.split('-');
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const m = Number(mo);
  return an && m && j ? `${Number(j)} ${mois[m - 1]} ${an}` : iso;
}

/** Hauteur des colonnes : arrondie au multiple de 10 Md€ au-dessus du maximum, pour des graduations rondes. */
function plafond(serie: Point[]): number {
  return Math.ceil(Math.max(...serie.map((p) => p.md)) / 10) * 10;
}

function Colonnes({ serie, derniere }: { serie: Point[]; derniere: number }) {
  const haut = plafond(serie);
  return (
    <div className="ui-colonnes" style={{ '--colonnes-haut': '11rem' } as CSSProperties}>
      <div className="ui-colonnes__axe" aria-hidden="true">
        {[haut, haut / 2].map((g) => <span key={g} style={{ bottom: `${(g / haut) * 100}%` }}>{frNum(g, 0)}</span>)}
      </div>
      <ol className="ui-colonnes__liste" aria-label="Intérêts par année ; le détail chiffré est dans le tableau ci-dessous">
        {[haut / 2].map((g) => <li key={`g${g}`} className="ui-colonnes__grille" aria-hidden="true" style={{ bottom: `calc(var(--colonnes-bas) + var(--colonnes-haut) * ${g / haut})` }} />)}
        {serie.map((p) => {
          const repere = p.annee === derniere ? 'derniere' : undefined;
          return (
            <li key={p.annee} className="ui-colonnes__col" data-repere={repere} style={{ '--h': `${(p.md / haut) * 100}%` } as CSSProperties}>
              <span className="sr-only">{p.annee}{NB}: {md(p.md)}</span>
              {repere && <span className="ui-colonnes__valeur tnum" aria-hidden="true">{frNum(p.md, 1)}</span>}
              <span className="ui-colonnes__barre" aria-hidden="true" style={{ height: `${(p.md / haut) * 100}%` }} />
              <span className="ui-colonnes__annee tnum" aria-hidden="true">{p.annee % 5 === 0 ? p.annee : ''}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** `question` : titre en question pour la page « Dette publique » ; sans lui, le titre énonce le résultat (page « Ticket »). */
export function DetteInterets({ question }: { question?: string } = {}) {
  const d = data.derniere;
  const creux = data.creux;
  const debut = data.serie[0];
  const budget = data.budget_etat;
  const execution = derniereExecution(budget);
  const facteur = d.md / creux.md;

  return (
    <Card className="ui-dette ui-interets" id="interets" kicker="Ce que coûte la dette chaque année" title={question ?? `En ${d.annee}, la dette a coûté ${md(d.md)} d’intérêts`}
      desc={<>Emprunter a un prix : chaque année, les <Terme t="administrations publiques">administrations publiques</Terme> (l’État, les collectivités locales et la Sécurité sociale) versent des <Terme t="intérêts de la dette">intérêts</Terme> à ceux qui leur ont prêté de l’argent. Le remboursement du capital n’est pas compté ici.</>}>
      <p className="ui-interets__chiffre">
        <span className="ui-interets__big tnum">{md(d.md)}</span>
        <span className="ui-interets__quoi">d’intérêts versés en {d.annee} par toutes les administrations publiques</span>
      </p>
      <p className="ui-keymsg"><strong>À retenir :</strong> en {d.annee}, la dette a coûté {md(d.md)} d’intérêts, soit {pct(d.pct_pib)} du <Terme t="PIB">PIB</Terme> et {pct(d.pct_depenses_publiques)} des <Terme t="dépenses publiques">dépenses publiques</Terme> ({md(d.depenses_publiques_md)}). C’est {facteur >= 2 ? 'plus du double' : `${frNum(facteur, 1)}${NB}fois`} du point le plus bas, en {creux.annee} ({md(creux.md)}).</p>
      <ChartFrame
        label={`Intérêts versés par les administrations publiques de ${debut.annee} à ${d.annee}, en milliards d’euros`}
        legend={`Intérêts versés chaque année par toutes les administrations publiques, en milliards d’euros (${debut.annee} à ${d.annee})`}
        table={{
          caption: `Intérêts versés par les administrations publiques, par année (${debut.annee} à ${d.annee})`,
          head: ['Année', 'Intérêts (Md€)', 'Part du PIB'],
          rows: data.serie.map((p) => [String(p.annee), frNum(p.md, 1), p.pct_pib != null ? `${frNum(p.pct_pib, 1)} %` : '—']),
        }}
      >
        <Colonnes serie={data.serie} derniere={d.annee} />
      </ChartFrame>
      <p className="ui-dette__hist">De {debut.annee} à {creux.annee}, la charge d’intérêts est passée de {md(debut.md)} à {md(creux.md)}. Depuis, elle est remontée à {md(d.md)} en {d.annee}.</p>
      {execution && (
        <details className="ui-disclosure">
          <summary>Pourquoi ce n’est pas le même chiffre que la « Charge de la dette » du ticket ?</summary>
          <div className="ui-dette__detail">
            <p>Le ticket range dans ses cinq plus grosses dépenses la mission « Engagements financiers de l’État », affichée « Charge de la dette ». C’est un chiffre du <strong>budget de l’État</strong> : il ne compte ni les collectivités locales ni la Sécurité sociale, et la mission contient aussi autre chose que des intérêts (garanties de l’État, épargne…). Le programme qui porte vraiment les intérêts de l’État est le programme 117, « Charge de la dette et trésorerie de l’État ».</p>
            <p>Ici, les {md(d.md)} de {d.annee} viennent de la <Terme t="comptabilité nationale">comptabilité nationale</Terme> (Eurostat) et couvrent <strong>toutes les administrations publiques</strong>. En {d.annee}, l’administration centrale seule (surtout l’État) en versait {md(d.administration_centrale_md)}, contre {md(execution.mission_md)} dépensés pour la mission dans le budget de l’État {execution.annee} : les deux méthodes de compte donnent des montants proches, mais pas identiques.</p>
            <figure className="ui-interets__budget">
              <figcaption className="ui-chart__legend">Budget de l’État : charge de la dette, en milliards d’euros (crédits de paiement)</figcaption>
              <ul className="ui-interets__annees">
                {budget.map((x) => (
                  <li key={x.annee}>
                    <span className="ui-interets__an">{x.annee} <span className="ui-interets__statut">({x.statut === 'proposé' ? 'montant proposé' : x.statut})</span></span>
                    <span className="ui-interets__ligne"><span>Programme 117 (intérêts de l’État)</span><span className="tnum">{md(x.programme_117_md)}</span></span>
                    <span className="ui-interets__ligne"><span>Mission « Engagements financiers »</span><span className="tnum">{md(x.mission_md)}</span></span>
                  </li>
                ))}
              </ul>
            </figure>
            <p className="ui-hero__src">Sources : {budget.map((b, i) => <span key={b.annee}>{i > 0 && ' ; '}<a href={b.source_url}>{b.source}</a></span>)}.</p>
          </div>
        </details>
      )}
      <p className="ui-hero__src">Source : <a href={data.meta.source_url}>{data.meta.source}</a>, données {d.annee}{data.meta.maj ? <>, jeu mis à jour le {dateFr(data.meta.maj)}</> : ''}. {data.meta.licence} <a href={href('/methode/')}>Méthode</a></p>
    </Card>
  );
}
