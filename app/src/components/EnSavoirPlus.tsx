// « En savoir plus » : en bas de chaque page de sujet, deux ou trois questions voisines pour continuer la lecture.
// Pas de chiffre ici : seulement des liens entre sujets, pour ne jamais dupliquer une donnée.
import { href } from '../App';
import type { Page } from '../routes';

type Lien = [chemin: string, question: string];

const SUITE: Partial<Record<Page, Lien[]>> = {
  recap: [['/ou-vont-mes-impots/', 'Où vont mes impôts ?'], ['/dette-publique/', 'À combien s’élève la dette ?'], ['/retraites/', 'Comment fonctionnent les retraites ?']],
  guide: [['/mon-argent/', 'Et mon impôt à moi, il va où ?'], ['/a-quoi-sert-la-tva/', 'À quoi sert la TVA ?'], ['/dette-publique/', 'Et la dette, elle monte à combien ?']],
  dette: [['/ou-vont-mes-impots/', 'Où vont mes impôts ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/retraites/', 'Comment fonctionnent les retraites ?']],
  tva: [['/ou-vont-mes-impots/', 'Où vont mes impôts ?'], ['/niches-fiscales/', 'Pourquoi certains paient moins d’impôt ?'], ['/mon-argent/', 'Combien de TVA je paie ?']],
  argent: [['/ou-vont-mes-impots/', 'Où vont mes impôts, en tout ?'], ['/retraites/', 'Que donnent mes cotisations retraite ?'], ['/ticket-de-la-france/', 'Et le budget de toute la France ?'], ['/niches-fiscales/', 'Qui paie moins d’impôt, et pourquoi ?']],
  deputes: [['/eurodeputes/', 'Et les eurodéputés élus en France ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
  eurodeputes: [['/deputes/', 'Et les députés français ?'], ['/europe/', 'Combien la France verse à l’Europe ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
  aide: [['/europe/', 'Et ce que la France verse à l’Europe ?'], ['/ticket-de-la-france/', 'Quelle place dans tout le budget ?'], ['/mon-argent/', 'Quelle part de mon impôt ?']],
  niches: [['/a-quoi-sert-la-tva/', 'À quoi sert la TVA ?'], ['/mon-argent/', 'Combien je paie, et pour quoi ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
  retraites: [['/ou-vont-mes-impots/', 'Où vont mes impôts ?'], ['/mon-argent/', 'Combien je cotise, et pour quoi ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
  europe: [['/aide/', 'Et l’aide aux pays en développement ?'], ['/eurodeputes/', 'Qui représente la France au Parlement européen ?'], ['/ticket-de-la-france/', 'Quelle place dans tout le budget ?']],
  marches: [['/prix/', 'Combien coûtent certains achats publics ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
  prix: [['/marches/', 'Combien d’entreprises répondent aux achats publics ?'], ['/ticket-de-la-france/', 'Où va tout l’argent public ?'], ['/methode/', 'D’où viennent ces chiffres ?']],
};

export function EnSavoirPlus({ page }: { page: Page }) {
  const liens = SUITE[page];
  if (!liens) return null;
  return (
    <nav className="ui-container app-suite" aria-labelledby="suite-titre">
      <h2 id="suite-titre">En savoir plus</h2>
      <ul>
        {liens.map(([chemin, question]) => (
          <li key={chemin}><a href={href(chemin)}>{question} <span aria-hidden="true">→</span></a></li>
        ))}
      </ul>
      <p className="app-suite__aide">
        <a href={href('/questions-frequentes/')}>Questions fréquentes</a>{' · '}<a href={href('/lecture-facile/')}>Version facile à lire</a>
      </p>
    </nav>
  );
}
