// Bloc « À qui on doit la dette », sur le ticket de la France.
// Chiffres : src/data/dette.json (data/dette/build_dette.py, Banque de France Webstat DET2).
import { href } from '../App';
import { frNum } from '../lib/format';
import { Bulle, Card, ChartFrame, Terme } from '../ui';
import data from '../data/dette.json';

const NB = '\u00a0';
const md = (v: number, d = 1) => `${frNum(v, d)}${NB}Md€`;

function trimestreFr(p: string): string {
  const [an, q] = p.split('-Q');
  return `${q}e trimestre ${an}`;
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

export function DetteDetenteurs() {
  const lignes = data.lignes;
  const max = Math.max(...lignes.map((l) => l.pct));
  const hist = data.historique_non_residents;
  const minH = hist.reduce((a, b) => (a.pct < b.pct ? a : b));
  const maxH = hist.reduce((a, b) => (a.pct > b.pct ? a : b));
  const histAnnuel = hist.filter((h) => h.periode.endsWith('Q4') || h === hist[0] || h === hist[hist.length - 1]);
  const m = data.comparaison_maastricht;
  const total = data.total_md;

  return (
    <Card className="ui-dette" id="detenteurs" kicker="Les prêteurs" title="À qui on doit la dette"
      desc={<>La <Terme t="dette publique">dette publique</Terme>{m ? <> d’Eurostat ({md(m.md)} fin {trimestreFr(m.periode)})</> : ''} compte tout ce que doivent l’État, la Sécurité sociale et les collectivités. Ici, on ne parle que de la <Terme t="dette négociable de l’État">dette négociable de l’État</Terme> : {md(total)} à la même date, en <Terme t="valeur de marché">valeur de marché</Terme>. Ce n’est pas le même périmètre{m ? ` (écart de ${md(m.ecart_md)})` : ''}.</>}>
      <p className="ui-dette__intro">Un <Terme t="non-résident">non-résident</Terme> est un prêteur dont le siège est hors de France. Parmi les résidents : la Banque de France, les banques, les assurances, les <Terme t="OPC">OPC</Terme> (fonds d’investissement), et, pour une très petite part, les ménages.</p>
      <p className="ui-keymsg"><strong>À retenir :</strong> à la fin du {data.meta.periode_libelle}, les non-résidents détenaient {frNum(data.non_residents_pct_officiel ?? data.non_residents_pct, 2)}{NB}% de ces titres ({md(data.non_residents_md)}). Les résidents en détenaient {frNum(data.residents_pct_officiel ?? data.residents_pct, 2)}{NB}%, surtout la Banque de France, les banques et les assurances.</p>
      <ChartFrame
        label={`Détention des titres de l’État à la fin du ${data.meta.periode_libelle}, en pourcentage de l’encours`}
        legend={`Part de la dette négociable de l’État détenue par chaque type de prêteur, fin ${data.meta.periode_libelle} (valeur de marché)`}
        table={{
          caption: `Encours et part de la dette négociable de l’État par type de prêteur, fin ${data.meta.periode_libelle}`,
          head: ['Prêteur', 'Encours (Md€)', 'Part'],
          rows: lignes.map((l) => [l.libelle, frNum(l.md, l.md < 1 ? 2 : 1), `${frNum(l.pct, l.pct < 0.1 ? 2 : 1)} %`]),
        }}
      >
        <ul className="ui-parts">
          {lignes.map((l) => (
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
      </ChartFrame>
      {hist.length > 1 && (
        <p className="ui-dette__hist">La part des non-résidents était de {frNum(hist[0].pct, 1)}{NB}% au {trimestreFr(hist[0].periode)}. Elle a atteint {frNum(maxH.pct, 1)}{NB}% au {trimestreFr(maxH.periode)}, est redescendue à {frNum(minH.pct, 1)}{NB}% au {trimestreFr(minH.periode)}, puis est remontée à {frNum(data.non_residents_pct_officiel ?? data.non_residents_pct, 1)}{NB}% au {data.meta.periode_libelle}.</p>
      )}
      <details className="ui-disclosure">
        <summary>Voir le détail par secteur résident et l’historique</summary>
        <div className="ui-dette__detail">
          <ChartFrame
            label={`Détail des détenteurs résidents, fin ${data.meta.periode_libelle}`}
            legend="Répartition entre les secteurs résidents (les non-résidents ne figurent pas dans ce tableau)"
            table={{
              caption: `Détention résidente des titres de l’État par secteur, fin ${data.meta.periode_libelle}`,
              head: ['Secteur résident', 'Encours (Md€)', 'Part du total'],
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
            label="Part des titres de l’État détenue par les non-résidents depuis 2008"
            legend="Part des non-résidents à chaque fin d’année (et au dernier trimestre publié)"
            table={{
              caption: 'Part et encours des titres de l’État détenus par les non-résidents, par trimestre',
              head: ['Période', 'Part', 'Encours non-résidents (Md€)', 'Encours total (Md€)'],
              rows: hist.map((h) => [trimestreFr(h.periode), `${frNum(h.pct, 2)} %`, frNum(h.md_non_residents, 1), frNum(h.md_total, 1)]),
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
      <p className="ui-hero__src">Source : <a href={data.meta.source_url}>{data.meta.source}</a>{data.meta.maj ? <>, mise à jour le {dateFr(data.meta.maj)}</> : ''}. Encours en valeur de marché, titres de l’État seulement. <a href={href('/methode/')}>Méthode</a></p>
    </Card>
  );
}
