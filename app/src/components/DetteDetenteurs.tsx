// Bloc « À qui on doit la dette », sur le ticket de la France.
// Chiffres : src/data/dette.json (data/dette/build_dette.py, Banque de France Webstat DET2).
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { href } from '../App';
import { frNum } from '../lib/format';
import { Bulle, Card, ChartFrame, Terme } from '../ui';
import data from '../data/dette.json';

const NB = ' ';
const md = (v: number, d = 1) => `${frNum(v, d)}${NB}Md€`;

function trimestreFr(p: string): string {
  const [an, q] = p.split('-Q');
  return `${q}e trimestre ${an}`;
}

function trimestreCourt(p: string): string {
  const [an, q] = p.split('-Q');
  return `T${q}${NB}${an}`;
}

function dateFr(iso: string): string {
  const [an, mo, j] = iso.split('-');
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const m = Number(mo);
  if (!an || !m || !j) return iso;
  return `${Number(j)} ${mois[m - 1]} ${an}`;
}

function part(p: number): string {
  if (p >= 0 && p < 0.1) return `< 0,1${NB}%`;
  return `${frNum(p, 1)}${NB}%`;
}

function Info({ libelle, definition, montant, pct, total }: { libelle: string; definition: string; montant: number; pct: number; total: number }) {
  const dec = montant < 1 ? 2 : 1;
  return (
    <>
      <strong>{libelle}</strong><br />
      {definition}<br />
      <span className="tnum">{md(montant, dec)}, soit {frNum(pct, pct < 0.1 ? 2 : 1)}{NB}% de {md(total)}.</span>
    </>
  );
}

function Lignes({ items, total, max, egal }: { items: typeof data.lignes; total: number; max: number; egal?: boolean }) {
  return (
    <ul className={egal ? 'ui-parts ui-parts--egal' : 'ui-parts'}>
      {items.map((l) => (
        <li key={l.id} className="ui-parts__row">
          <span className="ui-parts__name">
            <Bulle contenu={<Info libelle={l.libelle} definition={l.definition} montant={l.md} pct={l.pct} total={total} />}>{l.libelle}</Bulle>
          </span>
          <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${max > 0 ? (Math.max(0, l.pct) / max) * 100 : 0}%` }} /></span>
          <span className="ui-parts__val tnum">{md(l.md, l.md < 1 ? 2 : 1)}</span>
          <span className="ui-parts__pct tnum">{part(l.pct)}</span>
        </li>
      ))}
    </ul>
  );
}

/** `question` : titre en question pour la page « Dette publique » ; sans lui, le titre énonce le résultat (page « Ticket »). */
export function DetteDetenteurs({ question }: { question?: string } = {}) {
  const lignes = data.lignes;
  const etrangers = lignes.filter((l) => !l.resident);
  const france = lignes.filter((l) => l.resident);
  const max = Math.max(...lignes.map((l) => l.pct));
  const hist = data.historique_non_residents;
  const minH = hist.reduce((a, b) => (a.pct < b.pct ? a : b));
  const maxH = hist.reduce((a, b) => (a.pct > b.pct ? a : b));
  const histAnnuel = hist.filter((h) => h.periode.endsWith('Q4') || h === hist[0] || h === hist[hist.length - 1]);
  const m = data.comparaison_maastricht;
  const total = data.total_md;
  const menages = lignes.find((l) => l.id === 'menages');
  const aft = data.meta.sources_complementaires?.find((s) => s.id === 'aft-ra-2025');
  const pctEtr = data.non_residents_pct_officiel ?? data.non_residents_pct;
  const pctFr = data.residents_pct_officiel ?? data.residents_pct;

  return (
    <Card className="ui-dette" id="detenteurs" kicker="À qui on doit la dette" title={question ?? `Les investisseurs étrangers détiennent ${frNum(pctEtr, 0)}${NB}% des titres de l’État`}
      desc={<>Ici, on regarde seulement la <Terme t="dette négociable de l’État">dette négociable de l’État</Terme> : les titres (OAT, bons du Trésor) que l’État a vendus sur les marchés, soit {md(total)} à la fin du {data.meta.periode_libelle}, en <Terme t="valeur de marché">valeur de marché</Terme>.</>}>
      <p className="ui-dette__intro">Ces titres appartiennent à deux groupes : des <Terme t="investisseurs étrangers">investisseurs étrangers</Terme> (en statistique : <Terme t="non-résident">non-résidents</Terme>) et des <Terme t="investisseurs en France">investisseurs en France</Terme> (résidents) : la Banque de France, les banques, les assurances, les <Terme t="OPC">OPC</Terme> (fonds d’investissement), et, pour une très petite part, les ménages.</p>
      <p className="ui-keymsg"><strong>À retenir :</strong> à la fin du {data.meta.periode_libelle}, les investisseurs étrangers détenaient {frNum(pctEtr, 2)}{NB}% de ces titres ({md(data.non_residents_md)}). Les investisseurs en France en détenaient {frNum(pctFr, 2)}{NB}%, surtout la Banque de France, les banques et les assurances.</p>
      <ChartFrame
        label={`Détention des titres de l’État à la fin du ${data.meta.periode_libelle}, en pourcentage de l’encours`}
        legend={`Part de ces titres détenue par chaque type d’investisseur, fin ${data.meta.periode_libelle} (valeur de marché)`}
        table={{
          caption: `Encours et part de la dette négociable de l’État par type d’investisseur, fin ${data.meta.periode_libelle}`,
          head: ['Investisseur', 'Encours (Md€)', 'Part'],
          rows: lignes.map((l) => [l.libelle, frNum(l.md, l.md < 1 ? 2 : 1), `${frNum(l.pct, l.pct < 0.1 ? 2 : 1)} %`]),
        }}
      >
        <Lignes items={etrangers} total={total} max={max} />
        <h3 className="ui-dette__groupe">Investisseurs en France</h3>
        <Lignes items={france} total={total} max={max} egal />
      </ChartFrame>
      {aft && (
        <p className="ui-dette__intro">Qui sont-ils ? L’<a href={aft.url}>Agence France Trésor</a> indique que les détenteurs de la dette de l’État, en France comme à l’étranger, sont notamment des banques centrales, des fonds souverains, des gestionnaires d’actifs, des banques, des assureurs et des fonds de pension (rapport d’activité 2025). Pour la part détenue hors de France, la Banque de France ne publie pas le détail par pays ni par type d’investisseur.</p>
      )}
      {menages && menages.pct < 0.1 && (
        <p className="ui-dette__intro">Les ménages détiennent très peu de ces titres en direct ({md(menages.md, 2)}, soit {part(menages.pct)}). Une partie de leur épargne, notamment via l’assurance-vie, apparaît dans les lignes Assurances ou OPC.</p>
      )}
      {hist.length > 1 && (
        <p className="ui-dette__hist">La part des investisseurs étrangers était de {frNum(hist[0].pct, 1)}{NB}% au {trimestreFr(hist[0].periode)}. Elle a atteint {frNum(maxH.pct, 1)}{NB}% au {trimestreFr(maxH.periode)}, est redescendue à {frNum(minH.pct, 1)}{NB}% au {trimestreFr(minH.periode)}, puis est remontée à {frNum(pctEtr, 1)}{NB}% au {data.meta.periode_libelle}.</p>
      )}
      <details className="ui-disclosure">
        <summary>Voir le détail par secteur en France et l’historique</summary>
        <div className="ui-dette__detail">
          <ChartFrame
            label={`Détail des investisseurs en France, fin ${data.meta.periode_libelle}`}
            legend="Répartition entre les secteurs en France (les investisseurs étrangers ne figurent pas dans ce tableau)"
            table={{
              caption: `Détention en France des titres de l’État par secteur, fin ${data.meta.periode_libelle}`,
              head: ['Secteur en France', 'Encours (Md€)', 'Part du total'],
              rows: data.detail.map((l) => [l.libelle, frNum(l.md, l.md < 1 && l.md > -1 ? 2 : 1), `${frNum(l.pct, Math.abs(l.pct) < 0.1 ? 2 : 1)} %`]),
            }}
          >
            <ul className="ui-parts ui-parts--egal">
              {data.detail.map((l) => (
                <li key={l.id} className="ui-parts__row">
                  <span className="ui-parts__name">{l.libelle}</span>
                  <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${Math.max(0, l.pct) / max * 100}%` }} /></span>
                  <span className="ui-parts__val tnum">{md(l.md, Math.abs(l.md) < 1 ? 2 : 1)}</span>
                  <span className="ui-parts__pct tnum">{frNum(l.pct, Math.abs(l.pct) < 0.1 ? 2 : 1)}{NB}%</span>
                </li>
              ))}
            </ul>
          </ChartFrame>
          <ChartFrame
            label="Part des titres de l’État détenue par les investisseurs étrangers depuis 2008"
            legend="Part des investisseurs étrangers à chaque fin d’année (et au dernier trimestre publié)"
            table={{
              caption: 'Part et encours (en Md€) des titres de l’État détenus par les investisseurs étrangers, par trimestre',
              libellesCourts: true,
              head: ['Trimestre', 'Part', 'Étrangers', 'Total'],
              rows: hist.map((h) => [trimestreCourt(h.periode), `${frNum(h.pct, 1)} %`, frNum(h.md_non_residents, 1), frNum(h.md_total, 1)]),
            }}
          >
            <ul className="ui-parts ui-parts--egal">
              {histAnnuel.map((h) => (
                <li key={h.periode} className="ui-parts__row">
                  <span className="ui-parts__name">{h.periode.endsWith('Q4') ? h.periode.slice(0, 4) : trimestreFr(h.periode)}</span>
                  <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${(h.pct / 100) * 100}%` }} /></span>
                  <span className="ui-parts__val tnum">{frNum(h.pct, 1)}{NB}%</span>
                  <span className="ui-parts__pct tnum">{md(h.md_non_residents)}</span>
                </li>
              ))}
            </ul>
          </ChartFrame>
        </div>
      </details>
      <CalculPerimetre>
      {m && (
        <p className="ui-dette__intro">Ce total de {md(total)} n’est pas le même chiffre que les {md(m.md)} de <Terme t="dette publique">dette publique</Terme> affichés plus haut : ici, ce sont seulement les titres négociables de l’État, en valeur de marché (Banque de France) ; là, c’est la dette de toutes les <Terme t="administrations publiques">administrations publiques</Terme> (État, Sécurité sociale, collectivités), en valeur nominale, dite « de Maastricht » (Eurostat{m.periode ? `, fin ${trimestreFr(m.periode)}` : ''}).</p>
      )}
      </CalculPerimetre>
      <p className="ui-hero__src">Source : <a href={data.meta.source_url}>{data.meta.source}</a>, {data.meta.periode_libelle}{data.meta.maj ? <>, mise à jour le {dateFr(data.meta.maj)}</> : ''}. {data.meta.licence.replace(/ \(voir mentions légales du portail\)\.?$/, '')}{data.meta.mentions_legales_url ? <> (<a href={data.meta.mentions_legales_url}>mentions légales</a>)</> : ''}. Encours en valeur de marché, titres de l’État seulement. <a href={href('/methode/')}>Méthode</a></p>
    </Card>
  );
}
