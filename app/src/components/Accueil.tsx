// Page d'accueil : présente le concept du site, quelques chiffres clés sourcés et renvoie vers chaque rubrique.
// Aucun chiffre saisi à la main : tout vient de public/simulateur.json (généré depuis data/simulateur/).
import { href } from '../App';
import { totalNet } from '../lib/budget';
import { frNum } from '../lib/format';
import { type Simulateur } from '../lib/budget';
import { Card, Terme } from '../ui';

const NB = '\u00a0';

/** Trois parcours, chacun part d'une question qu'on se pose vraiment. */
const PARCOURS: { path: string; question: string; reponse: string }[] = [
  { path: '/mon-argent/', question: 'Combien je paie, et pour quoi ?', reponse: 'Indique ton impôt sur le revenu : le site le répartit entre la santé, l’école, la défense et les autres missions de l’État.' },
  { path: '/ticket-de-la-france/', question: 'Où va tout l’argent public ?', reponse: 'Le budget de la France sur un seul ticket de caisse : ce qui rentre, ce qui sort, et ce qu’il faut emprunter.' },
  { path: '/deputes/', question: 'Combien coûtent les élus ?', reponse: 'Le salaire et les moyens d’un député, et ce que disent les données officielles de sa participation.' },
];

/** Tous les sujets, rangés comme le menu. */
const THEMES: { titre: string; sujets: { path: string; titre: string; texte: string }[] }[] = [
  { titre: 'Élus', sujets: [
    { path: '/deputes/', titre: 'Députés', texte: 'Salaire, avantages, moyens de travail et participation, groupe par groupe.' },
    { path: '/eurodeputes/', titre: 'Eurodéputés', texte: 'Les eurodéputés élus en France et ce que disent les données officielles du Parlement européen.' },
  ] },
  { titre: 'Dépenses', sujets: [
    { path: '/aide/', titre: 'Aide à l’étranger', texte: 'Ce que la France donne ou prête aux pays en développement.' },
    { path: '/niches-fiscales/', titre: 'Niches fiscales', texte: 'Les règles qui font payer moins d’impôt à certains, et ce que l’État renonce à encaisser.' },
    { path: '/europe/', titre: 'France et Europe', texte: 'Ce que la France verse à l’Union européenne, ce qui revient, et le solde.' },
  ] },
  { titre: 'Achats', sujets: [
    { path: '/marches/', titre: 'Marchés publics', texte: 'Quand une administration achète, combien d’entreprises répondent ? Parfois une seule.' },
    { path: '/prix/', titre: 'Prix unitaires', texte: 'Ce que coûtent certains achats publics, comme une chaise d’école.' },
  ] },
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
          </p>
        </div>
      </section>

      <div className="ui-container ui-stack">
        <section aria-labelledby="parcours-titre">
          <h2 id="parcours-titre">Par où commencer{NB}?</h2>
          <p className="ui-prose">Choisis la question qui t’intéresse. Chaque page commence par l’essentiel, puis entre dans le détail.</p>
          <ol className="ui-grid ui-accueil__parcours">
            {PARCOURS.map((p) => (
              <li key={p.path} className="ui-card ui-accueil__rubrique">
                <h3><a href={href(p.path)}>{p.question}</a></h3>
                <p>{p.reponse}</p>
              </li>
            ))}
          </ol>
        </section>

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
          <h2 id="rubriques-titre">Tous les sujets</h2>
          {THEMES.map((t) => (
            <div key={t.titre} className="ui-accueil__theme">
              <h3>{t.titre}</h3>
              <ul className="ui-grid ui-accueil__rubriques">
                {t.sujets.map((r) => (
                  <li key={r.path} className="ui-card ui-accueil__rubrique">
                    <h4><a href={href(r.path)}>{r.titre}</a></h4>
                    <p>{r.texte}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <Card kicker="Lire le site" title="Simple ou détaillé">
          <div className="ui-prose">
            <p>Les pages Aide, Marchés, Prix et Mon argent ont deux modes. <strong>Simple</strong> donne l’essentiel en quelques phrases. <strong>Détaillé</strong> ajoute les tableaux et tous les chiffres. Ces pages s’ouvrent en Simple, et le bouton en haut de la page change de mode.</p>
            <p>Un mot souligné en pointillés a une définition{NB}: touche-le pour la lire.</p>
          </div>
        </Card>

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
