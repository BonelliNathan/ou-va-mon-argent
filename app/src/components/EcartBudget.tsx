// Explication de l'écart entre les deux totaux du budget 2026 de l'État (452,7 Md€ en loi, 448,3 Md€ en répartition par mission).
// Chiffres : src/data/recap.json (data/recap/build_recap.py : texte de la loi de finances 2026 et simulateur.json).
import { frNum } from '../lib/format';
import { Bulle } from '../ui';
import recap from '../data/recap.json';

const NB = '\u00a0';
const E = recap.ecart_budget;
const md = (meur: number) => `${frNum(meur / 1000, 1)}${NB}Md€`;

/** « Pourquoi deux totaux ? » : une phrase claire, avec le détail sourcé dans une info-bulle. */
export function EcartBudget({ court }: { court?: boolean }) {
  return (
    <>
      Pourquoi {md(E.depenses_art147_meur)} d’un côté et {md(E.etat_b_hors_remboursements_meur)} de l’autre ? La loi de finances donne deux totaux pour le même budget. L’écart de {md(E.depenses_art147_meur - E.etat_b_hors_remboursements_meur)} vient des{' '}
      <Bulle contenu={<>
        <strong>Dégrèvements d’impôts locaux</strong><br />
        La mission « Remboursements et dégrèvements » a deux parties : {md(E.programme_200_meur)} de remboursements d’impôts d’État (programme 200) et {md(E.programme_201_dont_impots_locaux_meur)} de dégrèvements d’impôts locaux (programme 201), c’est-à-dire des impôts locaux que l’État prend à sa charge.
        <br />Le tableau d’équilibre (article 147) ne retire que le programme 200. Ici, la mission entière est retirée. {!court && <>La différence est exactement le programme 201.<br /></>}
        <em>Source : loi n° 2026-103 de finances pour 2026, article 147 et état B.</em>
      </>}>dégrèvements d’impôts locaux</Bulle>, comptés dans un total et pas dans l’autre.
    </>
  );
}
