// Page « Dette publique » : combien, par habitant, pourquoi elle monte, combien coûtent les intérêts, à qui on la doit.
// Chiffres : recap.json (Eurostat gov_10q_ggdebt), faq-chiffres.json (par habitant), dette-interets.json (Eurostat D.41), dette.json (Banque de France).
import { href } from '../App';
import { Card, Terme } from '../ui';
import { CeQueNeDisentPas } from '../ui/CeQueNeDisentPas';
import { Essentiel } from '../ui/Essentiel';
import { NB, eur, mdEur, pct, trimestre } from '../lib/guides';
import { frNum } from '../lib/format';
import faq from '../data/faq-chiffres.json';
import recap from '../data/recap.json';
import interets from '../data/dette-interets.json';
import detenteurs from '../data/dette.json';
import { DetteDetenteurs } from './DetteDetenteurs';
import { DetteInterets } from './DetteInterets';
import { FaqSection } from './FaqSection';

export function DettePublique() {
  const d = recap.dette;
  const h = faq.dette;
  const i = interets.derniere;
  const hausse = d.md - d.md_avant;
  const etrangers = detenteurs.non_residents_pct_officiel ?? detenteurs.non_residents_pct;
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">La dette de la France · Eurostat, {trimestre(d.periode)}</p>
          <h1>À combien s’élève la dette publique de la France{NB}?</h1>
          <p className="ui-hero__lead">
            La question : combien la France doit-elle à ceux qui lui ont prêté de l’argent ? La <Terme t="dette publique">dette publique</Terme> est tout ce que l’État, la Sécurité sociale et les collectivités ont emprunté et n’ont pas encore remboursé. Elle atteint {mdEur(d.md)}, soit {pct(d.pct_pib, 1)} du <Terme t="PIB">PIB</Terme>.
          </p>
        </div>
      </section>
      <div className="ui-container ui-stack">
        <Essentiel phrases={[
          <>La dette publique de la France est de {mdEur(d.md)} au {trimestre(d.periode)}, soit {pct(d.pct_pib, 1)} de la richesse produite en un an (le PIB).</>,
          <>Divisée par le nombre d’habitants, elle représente environ {eur(h.par_habitant_eur)} par personne, bébés et retraités compris.</>,
          <>Les <Terme t="intérêts de la dette">intérêts</Terme> ont coûté {mdEur(i.md)} en {i.annee}, soit {pct(i.pct_depenses_publiques, 1)} des dépenses publiques.</>,
        ]} />

        <Card id="par-habitant" kicker="Par habitant" title={`Combien chaque habitant doit-il${NB}?`}
          desc="La question : si on partageait la dette entre tous les habitants, combien cela ferait-il ? C’est une division, pas une facture : personne ne reçoit un courrier pour la payer.">
          <p className="ui-keymsg"><strong>À retenir :</strong> {mdEur(d.md)} divisés par {frNum(h.population / 1e6, 1)}{NB}millions d’habitants font environ {eur(h.par_habitant_eur)} par habitant.</p>
          <p className="ui-prose ui-guide-fin">La dette est celle de toutes les <Terme t="administrations publiques">administrations publiques</Terme> (Eurostat, {trimestre(d.periode)}). La population est celle au 1<sup>er</sup>{NB}janvier {h.population_date.slice(0, 4)}, un chiffre provisoire de l’<a href={h.population_source_url}>Insee</a>. Les deux dates sont différentes : le résultat est un ordre de grandeur.</p>
        </Card>

        <Card id="pourquoi" kicker="Pourquoi elle monte" title={`Pourquoi la dette augmente-t-elle${NB}?`}
          desc={<>La question : d’où vient ce montant ? Chaque année où l’État dépense plus qu’il n’encaisse, la différence, le <Terme t="déficit">déficit</Terme>, est empruntée et s’ajoute à la dette. Pour {faq.etat.annee}, le budget de l’État prévoit {mdEur(faq.etat.deficit_a_financer_md)} à financer.</>}>
          <p className="ui-keymsg"><strong>À retenir :</strong> la dette était de {mdEur(d.md_avant)} au {trimestre(d.periode_avant)} ({pct(d.pct_pib_avant, 1)} du PIB). Elle a augmenté de {mdEur(hausse)} depuis.</p>
        </Card>

        <DetteInterets question={`Combien coûtent les intérêts de la dette${NB}?`} />
        <DetteDetenteurs question={`À qui la France doit-elle cet argent${NB}?`} />

        <div className="ui-prose ui-recap__note">
          <CeQueNeDisentPas>
            <li>La dette brute ne dit pas ce que l’État possède en face (bâtiments, participations, réserves) : elle compte seulement ce qui est dû.</li>
            <li>Un pourcentage du PIB compare la dette à la richesse du pays, il ne dit pas quand ni comment elle sera remboursée.</li>
          </CeQueNeDisentPas>
          <p className="ui-hero__src">Sources : <a href={d.source_url}>Eurostat, gov_10q_ggdebt</a> (dette) ; <a href={interets.meta.source_url}>Eurostat, gov_10a_main</a> (intérêts) ; Banque de France (détenteurs). Voir aussi <a href={href('/ticket-de-la-france/')}>le ticket de la France</a> et <a href={href('/mon-argent/')}>calcule où vont tes impôts</a>.</p>
        </div>

        <FaqSection titre={`Vos questions sur la dette de la France${NB}?`} questions={[
          { question: 'La dette de la France, c’est combien ?', reponse: <p>{mdEur(d.md)} au {trimestre(d.periode)}, soit {pct(d.pct_pib, 1)} du PIB (Eurostat). Elle était de {pct(d.pct_pib_avant, 1)} du PIB au {trimestre(d.periode_avant)}.</p> },
          { question: 'Quelle est la dette par habitant ?', reponse: <p>Environ {eur(h.par_habitant_eur)}. C’est la dette divisée par la population (provisoire, au 1<sup>er</sup>{NB}janvier {h.population_date.slice(0, 4)}). Ce n’est pas une somme que chaque habitant doit payer.</p> },
          { question: 'À qui la France doit-elle cet argent ?', reponse: <p>Pour les titres que l’État a vendus sur les marchés, {pct(etrangers, 0)} sont détenus par des investisseurs étrangers, le reste en France (Banque de France, {detenteurs.meta.periode_libelle}). Le détail par type d’investisseur est plus haut sur cette page.</p> },
          { question: 'Combien coûtent les intérêts de la dette ?', reponse: <p>{mdEur(i.md)} en {i.annee} pour toutes les administrations publiques, soit {pct(i.pct_pib, 1)} du PIB (Eurostat). C’est ce qui est payé aux prêteurs chaque année, en plus du remboursement du capital.</p> },
        ]} />
      </div>
    </>
  );
}
