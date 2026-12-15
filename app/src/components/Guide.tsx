// Guide « Où vont mes impôts ? » : toute la dépense publique (État, Sécurité sociale, collectivités), pas seulement le budget de l'État.
// Chiffres : simulateur.json (Insee, tableau 3.307, par fonction et par acteur), faq-chiffres.json, recap.json. Aucun montant écrit ici.
import { href } from '../App';
import { Card, TableWrap, Terme } from '../ui';
import { CeQueNeDisentPas } from '../ui/CeQueNeDisentPas';
import { Essentiel } from '../ui/Essentiel';
import type { Simulateur } from '../lib/budget';
import { NB, SUR_CENT, dateFr, eur, mdEur, partDe, partsParFonction, partsParSecteur, pct } from '../lib/guides';
import faq from '../data/faq-chiffres.json';
import { FaqSection } from './FaqSection';

/** Ce que couvre chaque fonction (définitions officielles de la classification COFOG, en mots simples). Qualitatif : aucun chiffre. */
const COUVRE: Record<string, string> = {
  GF10: 'retraites, famille, chômage, aides sociales',
  GF07: 'hôpitaux, soins remboursés, médicaments',
  GF01: 'administration, relations avec l’étranger, intérêts de la dette',
  GF04: 'transports, énergie, agriculture, aides aux entreprises',
  GF09: 'écoles, collèges, lycées, universités',
  GF02: 'armées et équipements militaires',
  GF03: 'police, justice, prisons, pompiers',
  GF06: 'logement, eau, éclairage public',
  GF08: 'culture, sport, médias publics',
  GF05: 'déchets, eaux usées, protection de la nature',
};
const SOUS_TITRE = 'Tout l’argent public, pas seulement l’État';

function Tableau({ legende, colonne, lignes }: { legende: string; colonne: string; lignes: { cle: string; nom: string; detail?: string; pct: number; md: number }[] }) {
  const sommeArrondie = lignes.reduce((a, l) => a + Math.round(l.pct), 0);
  return (
    <>
      <TableWrap label={legende}>
        <table className="ui-table">
          <caption className="ui-sr-only">{legende}</caption>
          <thead><tr><th scope="col">{colonne}</th><th scope="col" className="num">Pour {SUR_CENT}</th><th scope="col" className="num">Total</th></tr></thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.cle}>
                <td><strong>{l.nom}</strong>{l.detail && <><br /><span className="dp-petit">{l.detail}</span></>}</td>
                <td className="num tnum">{eur(l.pct)}</td>
                <td className="num tnum">{mdEur(l.md, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      {sommeArrondie !== 100 && <p className="dp-petit">Les montants sont arrondis à l’euro : leur somme peut différer de {SUR_CENT} d’un ou deux euros.</p>}
    </>
  );
}

export function Guide({ sim }: { sim: Simulateur | null }) {
  const dp = sim?.depense_publique;
  const fonctions = dp ? partsParFonction(dp) : [];
  const secteurs = dp ? partsParSecteur(dp) : [];
  const po = faq.prelevements;
  const etat = faq.etat;
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">{SOUS_TITRE}</p>
          <h1>Où vont mes impôts, et tout l’argent public{NB}?</h1>
          <p className="ui-hero__lead">
            La question : à quoi sert l’argent que paient les Français ? On appelle <Terme t="dépenses publiques">dépense publique</Terme> tout ce que paient ensemble l’État, la Sécurité sociale et les collectivités locales (communes, départements, régions).{dp && <> Voici où vont {SUR_CENT} de cette dépense en {dp.annee}.</>}
          </p>
        </div>
      </section>
      {dp && (
        <div className="ui-container ui-stack">
          <Essentiel phrases={[
            <>Sur {SUR_CENT} de dépense publique en {dp.annee}{NB}: {eur(partDe(fonctions, 'GF10').pct)} vont à la <Terme t="protection sociale">protection sociale</Terme> (retraites, famille, chômage), {eur(partDe(fonctions, 'GF07').pct)} à la santé et {eur(partDe(fonctions, 'GF09').pct)} à l’enseignement.</>,
            <>Cet argent est dépensé par la Sécurité sociale ({pct(partDe(secteurs, 'S1314').pct)}), l’État et ses opérateurs ({pct(partDe(secteurs, 'S13111').pct + partDe(secteurs, 'S13112').pct)}) et les collectivités locales ({pct(partDe(secteurs, 'S1313').pct)}), soit {mdEur(dp.total_md, 0)} en tout.</>,
            <>Il vient des impôts, des cotisations et de l’emprunt, mélangés : on ne peut pas suivre un euro d’impôt jusqu’à une dépense précise.</>,
          ]} />

          <Card id="tableau" kicker="Le tableau" title={`Où vont ${SUR_CENT} de dépense publique${NB}?`}
            desc={<>La question : pour chaque euro dépensé par les administrations publiques, à quoi sert-il ? Les statisticiens rangent la dépense en dix grandes <Terme t="fonction">fonctions</Terme>, les mêmes dans tous les pays européens.</>}>
            <Tableau legende={`Dépense publique par fonction en ${dp.annee}`} colonne="Fonction"
              lignes={fonctions.map((f) => ({ cle: f.code, nom: f.nom, detail: COUVRE[f.code], pct: f.pct, md: f.md }))} />
            <p className="ui-keymsg"><strong>À retenir :</strong> la protection sociale pèse à elle seule {pct(partDe(fonctions, 'GF10').pct)} de la dépense publique, devant la santé ({pct(partDe(fonctions, 'GF07').pct)}).</p>
          </Card>

          <Card id="acteurs" kicker="Qui paie" title={`Qui dépense : l’État, la Sécu ou les communes${NB}?`}
            desc="La question : qui décide et verse cet argent ? Le budget de l’État n’est qu’une partie : la Sécurité sociale et les collectivités dépensent aussi, avec leurs propres recettes.">
            <Tableau legende={`Dépense publique par acteur en ${dp.annee}`} colonne="Acteur"
              lignes={secteurs.map((s) => ({ cle: s.code, nom: s.nom, pct: s.pct, md: s.md }))} />
            <p className="dp-petit">Les « opérateurs » sont des organismes financés surtout par l’État, comme les universités ou le CNRS.</p>
          </Card>

          <Card id="recettes" kicker="D’où vient l’argent" title={`D’où vient l’argent${NB}?`}
            desc={<>La question : qui finance ces dépenses ? Les <Terme t="prélèvements obligatoires">prélèvements obligatoires</Terme> (impôts, cotisations sociales et CSG) atteignent {mdEur(po.total_md)} en {po.annee}, soit {pct(po.pct_pib, 1)} du PIB. Le reste est emprunté : pour le seul budget de l’État, {mdEur(etat.deficit_a_financer_md)} sont à financer en {etat.annee}.</>}>
            <p className="ui-prose">Voir le détail sur <a href={href('/ticket-de-la-france/')}>le ticket de la France</a>.</p>
          </Card>

          <div className="ui-prose ui-recap__note">
            <CeQueNeDisentPas>
              <li>La dépense publique n’est pas égale aux impôts payés : elle compte aussi ce que financent les cotisations sociales et l’emprunt.</li>
              <li>Une part élevée ne dit pas si l’argent est bien ou mal employé : le site montre où il va, pas son efficacité.</li>
            </CeQueNeDisentPas>
            <p className="ui-hero__src">Données {dp.annee}, mises à jour le {sim ? dateFr(sim.meta.extrait_le) : ''}. Source : <a href={dp.source_url}>{dp.source}</a> ; prélèvements : <a href={po.source_url}>Insee</a> ; budget de l’État : <a href={etat.source_url}>loi de finances</a>.</p>
          </div>

          <Card id="aller-plus-loin" kicker="Aller plus loin" title={`Et pour moi, concrètement${NB}?`}>
            <ul className="ui-recap__liste">
              <li><a href={href('/mon-argent/')}>Calcule où vont tes impôts</a> : ta propre répartition, calculée dans ton navigateur.</li>
              <li><a href={href('/ticket-de-la-france/')}>Le ticket de la France</a> : recettes, dépenses et dette sur un seul ticket.</li>
              <li><a href={href('/retraites/')}>Les retraites</a> : le plus gros poste de la protection sociale.</li>
              <li><a href={href('/niches-fiscales/')}>Les niches fiscales</a> : les impôts que l’État choisit de ne pas encaisser.</li>
              <li><a href={href('/questions-frequentes/')}>Toutes les questions fréquentes</a>.</li>
            </ul>
          </Card>

          <FaqSection titre={`Vos questions sur les impôts et la dépense publique${NB}?`} questions={[
            { question: 'À quoi servent mes impôts ?', reponse: <p>Ils paient les services publics et la protection sociale : {eur(partDe(fonctions, 'GF10').pct)} sur {SUR_CENT} de dépense publique vont à la protection sociale, {eur(partDe(fonctions, 'GF07').pct)} à la santé et {eur(partDe(fonctions, 'GF09').pct)} à l’enseignement ({dp.source}).</p> },
            { question: 'Combien l’État dépense-t-il en tout ?', reponse: <p>Toutes administrations publiques confondues, la dépense atteint {mdEur(dp.total_md, 0)} en {dp.annee}. L’État et ses opérateurs en dépensent {pct(partDe(secteurs, 'S13111').pct + partDe(secteurs, 'S13112').pct)}, la Sécurité sociale {pct(partDe(secteurs, 'S1314').pct)} et les collectivités locales {pct(partDe(secteurs, 'S1313').pct)}.</p> },
            { question: 'La Sécurité sociale, est-ce de l’impôt ?', reponse: <p>En partie. Sur {SUR_CENT} de prélèvements perçus par la Sécurité sociale en {po.annee}, {eur(po.secu_pct_cotisations)} sont des cotisations sociales et {eur(po.secu_pct_impots)} des impôts et taxes, dont la CSG.</p> },
            { question: 'Quelle différence entre le budget de l’État et la dépense publique ?', reponse: <p>Le budget de l’État ne couvre qu’une partie de la dépense publique. La dépense publique ajoute celle de la Sécurité sociale ({pct(partDe(secteurs, 'S1314').pct)} du total) et des collectivités locales ({pct(partDe(secteurs, 'S1313').pct)}).</p> },
          ]} />
        </div>
      )}
    </>
  );
}
