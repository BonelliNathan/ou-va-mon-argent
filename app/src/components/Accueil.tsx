import type { ReactNode } from 'react';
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
  { path: '/mon-argent/', question: 'Où vont mes impôts ?', reponse: 'Indique ton impôt sur le revenu : le site le répartit entre la santé, l’école, la défense et les autres missions de l’État.' },
  { path: '/ticket-de-la-france/', question: 'Où va tout l’argent public ?', reponse: 'Le budget de la France sur un seul ticket de caisse : ce qui rentre, ce qui sort, et ce qu’il faut emprunter.' },
  { path: '/retraites/', question: 'Comment fonctionnent les retraites ?', reponse: 'Poids dans les dépenses, déficit, nombre de cotisants par retraité, comparaisons et simulateur.' },
  { path: '/deputes/', question: 'Combien coûtent les élus ?', reponse: 'Le salaire et les moyens d’un député, et ce que disent les données officielles de sa participation.' },
];

/** Tous les sujets, rangés comme le menu. */
const THEMES: { titre: string; sujets: { path: string; titre: string; texte: string }[] }[] = [
  { titre: 'Élus', sujets: [
    { path: '/deputes/', titre: 'Députés', texte: 'Salaire, avantages, moyens de travail et participation, groupe par groupe.' },
    { path: '/eurodeputes/', titre: 'Eurodéputés', texte: 'Les eurodéputés élus en France et ce que disent les données officielles du Parlement européen.' },
  ] },
  { titre: 'Dépenses', sujets: [
    { path: '/retraites/', titre: 'Retraites', texte: 'Poids dans le budget, trois lectures du déficit, cotisants par retraité, systèmes étrangers et simulateur.' },
    { path: '/aide/', titre: 'Aide à l’étranger', texte: 'Ce que la France donne ou prête aux pays en développement.' },
    { path: '/niches-fiscales/', titre: 'Niches fiscales', texte: 'Les règles qui font payer moins d’impôt à certains, et ce que l’État renonce à encaisser.' },
    { path: '/europe/', titre: 'France et Europe', texte: 'Ce que la France verse à l’Union européenne, ce qui revient, et le solde.' },
  ] },
  { titre: 'Comprendre', sujets: [
    { path: '/ou-vont-mes-impots/', titre: 'Où vont mes impôts ?', texte: 'Le guide : toute la dépense publique, de la Sécurité sociale aux communes, sur un seul tableau.' },
    { path: '/dette-publique/', titre: 'La dette publique', texte: 'Combien la France doit, combien par habitant, et à qui.' },
    { path: '/a-quoi-sert-la-tva/', titre: 'À quoi sert la TVA ?', texte: 'Ce que c’est, ce qu’elle rapporte et la part qu’elle pèse dans les recettes.' },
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
  /** Questions de novice reprises telles quelles de la page Questions fréquentes (content/questions-frequentes.md), sans chiffre. */
  const questions: { question: string; reponse: ReactNode }[] = [
    {
      question: 'Où vont mes impôts ?',
      reponse: <p>Dans le budget de tout le pays : la Sécurité sociale, l’État et les collectivités. Aucun impôt n’est réservé à une dépense précise. La répartition chiffrée est sur la page <a href={href('/questions-frequentes/')}>Questions fréquentes</a>, et tu peux calculer ta part avec le <a href={href('/mon-argent/')}>simulateur</a>.</p>,
    },
    {
      question: 'D’où viennent les données ? Puis-je les réutiliser ?',
      reponse: <p>Elles viennent de sources publiques : OCDE, DECP, Assemblée nationale, impots.gouv.fr, INSEE, BCE, et pièces publiées par les acheteurs. Tous les fichiers du site sont sur la page <a href={href('/donnees/')}>Données</a>, avec leur source et leur licence.</p>,
    },
    {
      question: 'Mes données sont-elles envoyées quelque part ?',
      reponse: <p>Non, pas tes réponses. Le simulateur calcule tout dans ton navigateur. Le site mesure seulement sa fréquentation, sans cookie et sans montant exact (des tranches seulement). Seuls ton montant d’impôt (le temps de la visite) et ton choix de thème restent dans ton navigateur. Seul le lien « Copier le lien de mon résultat » contient tes réponses, et seulement si tu le copies.</p>,
    },
    {
      question: 'Que compte le simulateur ?',
      reponse: <p>Ce que tu paies à la puissance publique, directement ou dans les prix : cotisations, CSG et CRDS, impôt sur le revenu, TVA, taxes sur le carburant, l’énergie, le tabac et les assurances, taxe foncière, prélèvements sur les placements. Les cotisations de ton employeur sont affichées à part. Voir la <a href={href('/methode/')}>méthode</a>.</p>,
    },
    {
      question: 'Et si je ne connais pas un montant ?',
      reponse: <p>Réponds « Je ne sais pas » : le simulateur prend une moyenne nationale sourcée et marque la ligne « ≈ » sur le ticket.</p>,
    },
    {
      question: 'Le site est-il accessible ?',
      reponse: <p>Il est conçu pour l’être (clavier, lecteurs d’écran, zoom, contraste), mais il n’a pas fait l’objet d’un audit officiel. Voir la <a href={href('/accessibilite/')}>déclaration d’accessibilité</a> et la version <a href={href('/lecture-facile/')}>facile à lire</a>.</p>,
    },
  
  
  ];
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Argent public français, chiffres officiels</p>
          <h1>Où va mon argent{NB}?</h1>
          <p className="ui-hero__lead">
            Où vont mes impôts ? Chaque année, l’État, les communes et la Sécurité sociale dépensent des centaines de milliards d’euros. Ce site te montre où va cet argent, avec des chiffres officiels et leur source.
          </p>
          <p className="ui-accueil__cta">
            <a className="ui-btn ui-btn--primary" href={href('/mon-argent/')}>Où vont mes impôts{NB}?</a>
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
            <h2 id="chiffres-cles">Combien d’argent public circule en France{NB}?</h2>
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
          <h2 id="rubriques-titre">Que peut-on explorer sur le site{NB}?</h2>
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

        <section id="questions-frequentes" className="ui-accueil__faq" aria-labelledby="faq-titre">
          <h2 id="faq-titre">Quelles questions se pose-t-on le plus{NB}?</h2>
          {questions.map((q) => (
            <details key={q.question} className="ui-disclosure">
              <summary>{q.question}</summary>
              <div className="ui-accueil__faq-reponse">{q.reponse}</div>
            </details>
          ))}
          <p className="ui-accueil__faq-lien"><a href={href('/questions-frequentes/')}>Toutes les questions <span aria-hidden="true">→</span></a></p>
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
