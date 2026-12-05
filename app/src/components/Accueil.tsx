// Page d'accueil : présente le concept du site, quelques chiffres clés sourcés et renvoie vers chaque rubrique.
// Aucun chiffre saisi à la main : tout vient de public/simulateur.json (généré depuis data/simulateur/).
import { href } from '../App';
import { totalNet } from '../lib/budget';
import { frNum } from '../lib/format';
import { type Simulateur } from '../lib/budget';
import { Card } from '../ui';

const NB = '\u00a0';

const RUBRIQUES: { path: string; titre: string; texte: string }[] = [
  { path: '/mon-argent/', titre: 'Où va mon argent ?', texte: 'Entre le montant de ton impôt sur le revenu et vois comment il se répartit entre les missions du budget de l’État.' },
  { path: '/aide/', titre: 'Aide à l’étranger', texte: 'Ce que la France donne ou prête aux pays en développement, directement ou par des organisations internationales, d’après l’OCDE.' },
  { path: '/europe/', titre: 'France et Europe', texte: 'Ce que la France verse au budget de l’Union européenne, ce que l’UE dépense en France, et le solde net, d’après le Jaune budgétaire.' },
  { path: '/marches/', titre: 'Marchés publics', texte: 'Combien d’achats publics ne reçoivent qu’une seule offre, d’après les données officielles de la commande publique.' },
  { path: '/prix/', titre: 'Prix unitaires', texte: 'Ce que coûtent certains achats publics, comme une chaise d’école, d’après les documents publiés par les acheteurs.' },
  { path: '/methode/', titre: 'Méthode et sources', texte: 'D’où viennent les chiffres, comment ils sont calculés et quelles sont leurs limites.' },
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
            Ce site suit l’argent public français, chiffre par chiffre et source par source. Il montre ce que dépensent l’État, la Sécurité sociale et les collectivités, comment ton impôt se répartit, et ce que la France consacre à l’aide à l’étranger.
          </p>
          <p className="ui-accueil__cta">
            <a className="ui-btn ui-btn--primary" href={href('/mon-argent/')}>Où va mon argent{NB}?</a>
            <a className="ui-btn ui-btn--secondary" href="#rubriques">Voir les rubriques</a>
          </p>
        </div>
      </section>

      <div className="ui-container ui-stack">
        {sim && dep && pop && net != null && (
          <section aria-labelledby="chiffres-cles">
            <h2 id="chiffres-cles">Quelques chiffres clés</h2>
            <ul className="ui-grid ui-accueil__chiffres">
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum(dep.total_md, 0)}{NB}Md€</p>
                <p>de dépenses publiques en {dep.annee}, pour l’État, ses organismes, les collectivités locales et la Sécurité sociale réunis.</p>
              </li>
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum((dep.total_md * 1e9) / pop)}{NB}€</p>
                <p>de dépenses publiques par habitant en {dep.annee} ({frNum(pop / 1e6, 1)}{NB}millions d’habitants).</p>
              </li>
              <li className="ui-card">
                <p className="ui-accueil__valeur">{frNum(net / 1e9, 1)}{NB}Md€</p>
                <p>de dépenses du budget général de l’État votées pour 2026, hors remboursements et dégrèvements d’impôts.</p>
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
          <h2 id="rubriques-titre">Les rubriques</h2>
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
