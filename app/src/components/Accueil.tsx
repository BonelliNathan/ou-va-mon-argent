// Page d'accueil : présente le concept du site, quelques chiffres clés sourcés et renvoie vers chaque rubrique.
// Aucun chiffre saisi à la main : tout vient de public/simulateur.json (généré depuis data/simulateur/).
import { href } from '../App';
import { totalNet } from '../lib/budget';
import { frNum } from '../lib/format';
import { type Simulateur } from '../lib/budget';
import { Card, Terme } from '../ui';

const NB = '\u00a0';

const RUBRIQUES: { path: string; titre: string; texte: string }[] = [
  { path: '/ticket-de-la-france/', titre: 'Le ticket de la France', texte: 'Tout le site sur un seul ticket de caisse : ce que l’État encaisse, ce qu’il dépense, le déficit, la dette, l’Europe et l’aide à l’étranger.' },
  { path: '/deputes/', titre: 'Ce que coûte un député', texte: 'Salaire, avantages et moyens de travail d’un député, l’hémicycle par groupe, et ce que disent les données officielles de sa participation.' },
  { path: '/mon-argent/', titre: 'Où va mon argent ?', texte: 'Combien tu paies à l’État en un an, et à quoi sert ton impôt, mission par mission.' },
  { path: '/aide/', titre: 'Aide à l’étranger', texte: 'Ce que la France donne ou prête aux pays en développement, et ce qui passe par des organisations internationales.' },
  { path: '/europe/', titre: 'France et Europe', texte: 'Ce que la France verse à l’Union européenne, ce qui revient en France, et le solde.' },
  { path: '/marches/', titre: 'Marchés publics', texte: 'Quand une administration achète quelque chose, combien d’entreprises répondent ? Parfois une seule.' },
  { path: '/prix/', titre: 'Prix unitaires', texte: 'Ce que coûtent certains achats publics, comme une chaise d’école.' },
  { path: '/niches-fiscales/', titre: 'Niches fiscales', texte: 'Les règles qui font payer moins d’impôt à certains : ce que l’État renonce à encaisser, et les plus grosses.' },
  { path: '/methode/', titre: 'Méthode et sources', texte: 'D’où viennent les chiffres, comment ils sont calculés, et leurs limites.' },
];

export function Accueil({ sim }: { sim: Simulateur | null }) {
  const pop = sim?.population.valeur;
  const dep = sim?.depense_publique;
  const net = sim ? totalNet(sim) : null;
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Argent public français, chiffres officiels</p>
          <h1>Où va mon argent{NB}?</h1>
          <p className="ui-hero__lead">
            Chaque année, l’État, les communes et la Sécurité sociale dépensent des centaines de milliards d’euros. Ce site te montre où va cet argent, avec des chiffres officiels et leur source.
          </p>
          <p className="ui-accueil__cta">
            <a className="ui-btn ui-btn--primary" href={href('/mon-argent/')}>Où va mon argent{NB}?</a>
            <a className="ui-btn ui-btn--secondary" href={href('/ticket-de-la-france/')}>Le ticket de la France</a>
            <a className="ui-accueil__lien" href={href('/deputes/')}>Ce que coûte un député →</a>
          </p>
        </div>
      </section>

      <div className="ui-container ui-stack">
        {sim && dep && pop && net != null && (
          <section aria-labelledby="chiffres-cles">
            <h2 id="chiffres-cles">Trois chiffres pour se repérer</h2>
            <p className="ui-prose">La question : combien d’argent public circule en France chaque année ? Voici l’ordre de grandeur, du plus large (tout le pays) au plus précis (le budget de l’État).</p>
            <ul className="ui-grid ui-accueil__chiffres">
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum(dep.total_md, 0)}{NB}Md€</p>
                <p>de <Terme t="dépenses publiques">dépenses publiques</Terme> en {dep.annee}. C’est tout ce que paient l’État, les communes et la Sécurité sociale, ensemble.</p>
              </li>
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum((dep.total_md * 1e9) / pop)}{NB}€</p>
                <p>de dépenses publiques par habitant. Ce sont les dépenses de {dep.annee} divisées par la population au 1<sup>er</sup>{NB}janvier {sim.population.date.slice(0, 4)} ({frNum(pop / 1e6, 1)}{NB}millions d’habitants, chiffre provisoire), bébés et retraités compris. Les deux années sont différentes : la population de {dep.annee} n’est pas encore publiée dans nos données.</p>
              </li>
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum(net / 1e9, 1)}{NB}Md€</p>
                <p>pour le <Terme t="budget général">budget général de l’État</Terme> en 2026, hors remboursements d’impôts, en <Terme t="crédits de paiement">crédits de paiement</Terme>. C’est la part que ton impôt sur le revenu finance.</p>
              </li>
            </ul>
            <p className="ui-hero__src">
              Sources : <a href={dep.source_url}>{dep.source}</a>,{' '}
                <a href={sim.population.source_url}>{sim.population.source}</a> ({sim.population.date.slice(0, 4)}, provisoire),{' '}
                <a href={sim.budget.source_url}>loi de finances 2026, état B</a>.
            </p>
          </section>
        )}

        <section id="rubriques" aria-labelledby="rubriques-titre">
          <h2 id="rubriques-titre">Par où commencer ?</h2>
          <ul className="ui-grid ui-accueil__rubriques">
            {RUBRIQUES.map((r) => (
              <li key={r.path} className="ui-card ui-accueil__rubrique">
                <h3><a href={href(r.path)}>{r.titre}</a></h3>
                <p>{r.texte}</p>
              </li>
            ))}
          </ul>
        </section>

        <Card kicker="Principe" title="Aucun chiffre inventé">
          <div className="ui-prose">
            <p>Chaque montant vient d’une source officielle, citée sous le chiffre, avec sa fiabilité et ses limites. Quand une donnée manque, le site le dit au lieu de l’estimer en silence.</p>
            <p><a href={href('/methode/')}>Lire la méthode</a>{' · '}<a href={href('/lecture-facile/')}>Version facile à lire</a></p>
          </div>
        </Card>
      </div>
    </>
  );
}
