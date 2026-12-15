// Page « À quoi sert la TVA ? » : ce que c'est, sa part des prélèvements (Insee 2025) et des recettes fiscales de l'État (LFI 2026, état A).
// Chiffres : tva.json (data/tva/build_tva.py), faq-chiffres.json, niches.json. Aucun montant écrit ici.
import { href } from '../App';
import { Card, TableWrap, Terme } from '../ui';
import { CeQueNeDisentPas } from '../ui/CeQueNeDisentPas';
import { Essentiel } from '../ui/Essentiel';
import { NB, SUR_CENT, eur, mdEur, pct, regrouperRecettesEtat } from '../lib/guides';
import faq from '../data/faq-chiffres.json';
import tva from '../data/tva.json';
import niches from '../data/niches.json';
import { FaqSection } from './FaqSection';

export function Tva() {
  const po = faq.prelevements;
  const lignes = regrouperRecettesEtat(tva.lignes);
  const tvaNiches = niches.par_impot_meur['Taxe sur la valeur ajoutée'];
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Un impôt dans le prix de tout ce qu’on achète</p>
          <h1>À quoi sert la TVA en France{NB}?</h1>
          <p className="ui-hero__lead">
            La question : où va l’argent de la <Terme t="TVA">TVA</Terme> ? C’est l’impôt qui s’ajoute au prix de presque tout ce qu’on achète. Les entreprises l’encaissent puis la reversent : au final, c’est le consommateur qui la paie. Elle rapporte {mdEur(po.tva_md)} en {po.annee}.
          </p>
        </div>
      </section>
      <div className="ui-container ui-stack">
        <Essentiel phrases={[
          <>Sur {SUR_CENT} d’impôts, de cotisations et de CSG prélevés en {po.annee}, {eur(po.pct_tva)} viennent de la TVA ({mdEur(po.tva_md)}).</>,
          <>Dans les recettes fiscales de l’État prévues pour {tva.annee}, la TVA nette pèse {pct(tva.tva_part_pct)} ({mdEur(tva.tva_meur / 1000)}), autant que l’impôt sur le revenu ({pct(tva.ir_part_pct)}).</>,
          <>Tu la paies sans la voir : elle est déjà dans le prix affiché en magasin.</>,
        ]} />

        <Card id="comment" kicker="Le principe" title={`Comment fonctionne la TVA${NB}?`}
          desc="La question : qui paie, et qui encaisse ? À chaque étape, de la fabrication à la vente, l’entreprise ajoute la TVA à son prix. Elle reverse à l’État la différence entre la TVA qu’elle a encaissée et celle qu’elle a payée à ses fournisseurs.">
          <div className="ui-prose">
            <p>Au bout de la chaîne, c’est le client qui supporte toute la TVA : <Terme t="HT">hors taxes</Terme>, le prix est plus bas ; <Terme t="TTC">toutes taxes comprises</Terme>, il inclut la TVA. Les taux sont différents selon les produits : certains sont plus taxés que d’autres.</p>
          </div>
        </Card>

        <Card id="part-etat" kicker="Part des recettes" title={`Quelle part des recettes de l’État${NB}?`}
          desc={<>La question : sur chaque euro d’impôt que l’État encaisse, combien vient de la TVA ? Voici les <Terme t="recettes fiscales nettes">recettes fiscales nettes</Terme> du budget de l’État prévues pour {tva.annee}, soit {mdEur(tva.total_recettes_fiscales_nettes_meur / 1000)}.</>}>
          <TableWrap label={`Recettes fiscales nettes de l’État prévues pour ${tva.annee}`}>
            <table className="ui-table">
              <caption className="ui-sr-only">Recettes fiscales nettes de l’État prévues pour {tva.annee}</caption>
              <thead><tr><th scope="col">Impôt</th><th scope="col" className="num">Pour {SUR_CENT}</th><th scope="col" className="num">Total</th></tr></thead>
              <tbody>
                {lignes.map((l) => (
                  <tr key={l.libelle}><td>{l.libelle}</td><td className="num tnum">{eur(l.pct)}</td><td className="num tnum">{mdEur(l.meur / 1000)}</td></tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <p className="ui-keymsg"><strong>À retenir :</strong> la TVA fait {pct(tva.tva_part_pct)} des recettes fiscales de l’État, mais seulement {pct(po.pct_tva)} de l’ensemble des prélèvements obligatoires. Les deux chiffres ne comptent pas la même chose : le second ajoute les cotisations sociales, la CSG et les impôts locaux.</p>
        </Card>

        <Card id="ou-va" kicker="Où elle va" title={`La TVA va-t-elle seulement à l’État${NB}?`}
          desc={<>La question : tout l’argent de la TVA arrive-t-il dans le budget de l’État ? Non. La TVA « nette » ci-dessus est la part qui reste à l’État. La TVA totale est plus grande ({mdEur(po.tva_md)} en {po.annee}, Insee) : une partie est reversée à la Sécurité sociale et aux collectivités locales.</>}>
          <p className="ui-prose">Le site n’a pas encore le détail chiffré de ces parts. Les deux montants ne portent pas sur la même année : il ne faut pas les soustraire.</p>
        </Card>

        <Card id="taux-reduits" kicker="Les exceptions" title={`Les taux réduits coûtent-ils cher${NB}?`}
          desc="La question : certains produits sont moins taxés. Ce choix a un coût pour l’État, rangé parmi les niches fiscales.">
          <p className="ui-keymsg"><strong>À retenir :</strong> les règles de TVA classées comme niches fiscales coûtent {mdEur(tvaNiches / 1000)} de recettes en moins en {faq.niches.annee}. Voir <a href={href('/niches-fiscales/')}>les niches fiscales</a>.</p>
        </Card>

        <div className="ui-prose ui-recap__note">
          <CeQueNeDisentPas>
            <li>La TVA nette de l’État est une prévision de la loi de finances, pas un montant encaissé.</li>
            <li>Les chiffres de l’État (prévision) et de l’ensemble des prélèvements (constat Insee) ne portent pas sur la même année.</li>
          </CeQueNeDisentPas>
          <p className="ui-hero__src">Sources : <a href={tva.source_url}>{tva.source}</a> (calcul : <code>data/tva/build_tva.py</code>) ; <a href={po.source_url}>Insee, prélèvements obligatoires {po.annee}</a>. Voir aussi <a href={href('/ou-vont-mes-impots/')}>où vont mes impôts</a> et <a href={href('/mon-argent/')}>calcule où vont tes impôts</a>.</p>
        </div>

        <FaqSection titre={`Vos questions sur la TVA${NB}?`} questions={[
          { question: 'C’est quoi la TVA ?', reponse: <p>La taxe sur la valeur ajoutée est un impôt compris dans le prix de presque tout ce qu’on achète. Les entreprises la collectent et la reversent à l’État.</p> },
          { question: 'Quelle part des recettes de l’État vient de la TVA ?', reponse: <p>{pct(tva.tva_part_pct)} des recettes fiscales nettes prévues pour {tva.annee} ({mdEur(tva.tva_meur / 1000)} sur {mdEur(tva.total_recettes_fiscales_nettes_meur / 1000)}), d’après l’état A de la loi de finances.</p> },
          { question: 'Combien rapporte la TVA en tout ?', reponse: <p>{mdEur(po.tva_md)} en {po.annee}, soit {pct(po.pct_tva)} des prélèvements obligatoires (Insee). C’est la deuxième grande catégorie après les cotisations sociales ({pct(po.pct_cotisations)}).</p> },
          { question: 'La TVA va-t-elle seulement à l’État ?', reponse: <p>Non. Une partie est reversée à la Sécurité sociale et aux collectivités locales. Le montant de la TVA nette de l’État ({mdEur(tva.tva_meur / 1000)}) est donc plus petit que la TVA totale ({mdEur(po.tva_md)}), calculée pour une autre année.</p> },
        ]} />
      </div>
    </>
  );
}
