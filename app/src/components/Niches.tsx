// Page « Niches fiscales » : ce que l'État renonce à encaisser (dépenses fiscales du PLF 2026).
// Chiffres : src/data/niches.json (data/niches/build_niches.py, Budget vert du PLF 2026). Les textes « c'est / qui en profite » sont qualitatifs,
// écrits d'après le libellé officiel de chaque dispositif ; les montants et les évolutions sont calculés.
import { href } from '../App';
import { frNum } from '../lib/format';
import { Bulle, Card, Terme } from '../ui';
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { CeQueNeDisentPas } from '../ui/CeQueNeDisentPas';
import { Essentiel } from '../ui/Essentiel';
import data from '../data/niches.json';

const NB = '\u00a0';
const md = (meur: number, d = 1) => `${frNum(meur / 1000, d)}${NB}Md€`;

type Niche = (typeof data.top)[number];
/** Ce que c'est, qui en profite. Qualitatif : aucun chiffre hors du fichier officiel. */
const TEXTE: Record<string, { nom: string; cest: string; qui: string }> = {
  '200302': { nom: 'Crédit d’impôt recherche', cest: 'Une entreprise qui fait de la recherche et du développement déduit de son impôt une partie de ces dépenses.', qui: 'Les entreprises qui font de la recherche en France.' },
  '110246': { nom: 'Emploi d’un salarié à domicile', cest: 'Un crédit d’impôt pour les sommes payées à une personne employée à domicile (ménage, garde d’enfants, aide aux personnes âgées…).', qui: 'Les ménages qui emploient quelqu’un à domicile.' },
  '120401': { nom: 'Abattement de 10 % sur les pensions', cest: 'Une partie des pensions et retraites n’est pas prise en compte pour calculer l’impôt sur le revenu.', qui: 'Les retraités et les personnes qui perçoivent une pension.' },
  '520110': { nom: 'Transmission d’entreprise', cest: 'Quand une entreprise est donnée ou transmise en héritage, une partie de sa valeur n’est pas taxée, sous conditions.', qui: 'Les héritiers ou donataires d’entreprises, et les chefs d’entreprise qui les transmettent.' },
  '120108': { nom: 'Participation et intéressement', cest: 'Les sommes versées aux salariés au titre de la participation, de l’intéressement ou de plans d’épargne salariale ne sont pas soumises à l’impôt sur le revenu, sous conditions.', qui: 'Les salariés d’entreprises qui ont ces dispositifs.' },
  '730213': { nom: 'TVA à 10 % sur les travaux dans les logements', cest: 'Les travaux d’amélioration ou d’entretien dans un logement de plus de deux ans sont soumis à un taux de TVA de 10 % et non au taux normal.', qui: 'Les propriétaires et les occupants qui font faire des travaux, et les artisans du bâtiment.' },
  '730221': { nom: 'TVA à 10 % dans la restauration', cest: 'La restauration commerciale (sur place ou à emporter) est soumise à un taux de TVA de 10 % et non au taux normal.', qui: 'Les clients et les restaurateurs.' },
  '120146': { nom: 'Heures supplémentaires', cest: 'Les rémunérations des heures supplémentaires ne sont pas soumises à l’impôt sur le revenu, dans certaines limites.', qui: 'Les salariés qui font des heures supplémentaires.' },
  '110201': { nom: 'Réduction d’impôt pour les dons', cest: 'Une partie des dons faits à des associations et organismes d’intérêt général est retranchée de l’impôt.', qui: 'Les particuliers qui donnent, et indirectement les associations.' },
  '110203': { nom: 'Frais de garde des jeunes enfants', cest: 'Un crédit d’impôt pour les frais de garde des enfants de moins de 6 ans hors du domicile.', qui: 'Les parents de jeunes enfants.' },
  '210309': { nom: 'Réduction d’impôt pour les dons des entreprises', cest: 'Une partie des dons faits par une entreprise à des œuvres ou organismes d’intérêt général est retranchée de son impôt.', qui: 'Les entreprises qui font du mécénat, et indirectement les organismes qui reçoivent.' },
  '800229': { nom: 'Gazole pour les travaux agricoles et forestiers', cest: 'Un tarif réduit de la taxe sur les carburants (remboursement) pour le gazole, le fioul lourd et le gaz de pétrole liquéfié utilisés pour les travaux agricoles et forestiers.', qui: 'Les exploitants agricoles et forestiers.' },
};

function Info({ n, rang }: { n: Niche; rang: number }) {
  const t = TEXTE[n.code];
  const evo = n.m2025 ? ((n.m2026 / n.m2025 - 1) * 100) : null;
  return (
    <>
      <strong>{t?.nom ?? n.libelle}</strong><br />
      {t && <>{t.cest}<br /><em>Qui en profite : </em>{t.qui}<br /></>}
      <span className="tnum">Coût prévu en 2026 : {md(n.m2026, 2)}, soit {frNum((n.m2026 / data.total_meur) * 100, 1)} % du total ({rang}{rang === 1 ? 'ʳᵉ' : 'ᵉ'} niche).</span>
      {evo != null && Math.abs(evo) >= 0.5 && <><br />Prévision 2025 : {md(n.m2025!, 2)}, {evo > 0 ? 'hausse' : 'baisse'} de {frNum(Math.abs(evo), 0)} %.</>}
      {evo != null && Math.abs(evo) < 0.5 && <><br />Même montant prévu en 2025.</>}
      <br /><span>{n.impot} · mission « {n.mission} »</span>
    </>
  );
}

export function Niches() {
  const top = data.top;
  const max = top[0].m2026;
  const impots = Object.entries(data.par_impot_meur).slice(0, 5);
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Ce que l’État n’encaisse pas</p>
          <h1>Que sont les niches fiscales, et combien coûtent-elles{NB}?</h1>
          <p className="ui-hero__lead">
            La question : l’État ne fait pas que dépenser, il renonce aussi à encaisser de l’argent. Ces renoncements s’appellent des <Terme t="dépense fiscale">dépenses fiscales</Terme>, ou niches fiscales. Pour 2026, elles coûtent {md(data.total_meur)}.
          </p>
        </div>
      </section>
      <div className="ui-container ui-stack">
        <Essentiel phrases={[
         <>Les niches fiscales coûtent {md(data.total_meur)} de recettes en moins, selon les prévisions du budget.</>,
          <>Les {data.top.length} plus grosses niches pèsent {frNum(data.part_des_12_premieres_pct, 0)}{NB}% de ce total.</>,
          <>Une niche fiscale est une règle qui fait payer moins d’impôt à certains : l’État ne verse rien, mais il encaisse moins.</>,
        ]} />
        <Card kicker="Le coût total" title={`${md(data.total_meur)} de recettes en moins`}
          desc={<>Une <Terme t="dépense fiscale">dépense fiscale</Terme> est une règle qui fait payer moins d’impôt à certains : un <Terme t="crédit d’impôt">crédit d’impôt</Terme>, un <Terme t="abattement">abattement</Terme>, un taux réduit de TVA. L’État ne verse rien, mais il encaisse moins. On additionne ici les {data.n_chiffrees} dispositifs dont le coût est chiffré, sur {data.n_lignes} listés.</>}>
          <p className="ui-keymsg"><strong>À retenir :</strong> {md(data.total_meur)} en 2026 (prévision). Les {top.length} premières niches pèsent {frNum(data.part_des_12_premieres_pct, 0)} % du total. Les autres sont plus petites et plus nombreuses.</p>
          <ul className="ui-recap__liste">
            {impots.map(([nom, v]) => <li key={nom}><strong>{md(v)}</strong> : {nom.toLowerCase().replace('impôt sur le revenu et impôt sur les sociétés', 'impôt sur le revenu et sur les sociétés')}</li>)}
          </ul>
        </Card>
        <Card kicker="Les plus grosses" title={`Les ${top.length} plus grosses niches font ${frNum(data.part_des_12_premieres_pct, 0)}${NB}% du coût total`}
          desc="La question : quelles règles coûtent le plus ? Survole ou touche un nom pour savoir ce que c’est, qui en profite, et ce que ça coûte.">
          <ol className="ui-parts">
            {top.map((n, i) => (
              <li key={n.code} className="ui-parts__row">
                <span className="ui-parts__name"><Bulle contenu={<Info n={n} rang={i + 1} />}>{TEXTE[n.code]?.nom ?? n.libelle}</Bulle></span>
                <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${(n.m2026 / max) * 100}%` }} /></span>
                <span className="ui-parts__val tnum">{md(n.m2026, 2)}</span>
                <span className="ui-parts__pct tnum">{frNum((n.m2026 / data.total_meur) * 100, 1)} %</span>
              </li>
            ))}
          </ol>
        </Card>
        <div className="ui-prose ui-recap__note">
          <CalculPerimetre>
          <p>Un coût en niche fiscale n’est pas une dépense du budget : c’est une recette en moins. Le total est un ordre de grandeur : les dispositifs interagissent entre eux, certains ne sont pas chiffrables, et la liste dépend de ce que l’administration considère comme une règle « dérogatoire ». Les montants de 2026 sont des prévisions du projet de loi de finances, pas des montants constatés.</p>
          <p>Ce n’est pas un jugement : beaucoup de niches financent des choix collectifs (garde d’enfants, dons, recherche). Le site montre le coût, pas l’utilité.</p>
          </CalculPerimetre>
          <CeQueNeDisentPas>
            <li>Le coût d’une niche ne dit pas si elle est utile : le site montre le coût, pas l’utilité.</li>
            <li>Le total est un ordre de grandeur : certains dispositifs ne sont pas chiffrables, et la liste dépend de ce que l’administration considère comme une règle « dérogatoire ».</li>
            <li>Les montants sont des prévisions du projet de loi de finances, pas des montants constatés.</li>
          </CeQueNeDisentPas>
          <p className="ui-hero__src">Source : <a href={data.meta.source_url}>{data.meta.source}</a>, colonne « PLF 2026 ». Calcul : <code>data/niches/build_niches.py</code>. <a href={href('/ticket-de-la-france/')}>Retour au ticket de la France</a> · <a href={href('/methode/')}>Méthode</a></p>
        </div>
      </div>
    </>
  );
}
