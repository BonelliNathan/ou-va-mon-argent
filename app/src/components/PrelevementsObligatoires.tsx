// Bloc « Tous les prélèvements obligatoires », sur le ticket de la France.
// Chiffres : src/data/prelevements.json (data/prelevements/build_prelevements.py, Insee tableaux 3.216 et 3.217).
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { href } from '../App';
import { frNum } from '../lib/format';
import { Card, Terme, insecables } from '../ui';
import { TERMES } from '../lib/termes';
import data from '../data/prelevements.json';

const NB = '\u00a0';
const md = (v: number) => `${frNum(Math.abs(v), 1)}${NB}Md€`;
// Notes du JSON : aucun chiffre ne doit se retrouver séparé de son unité ou de son % en fin de ligne.
const unitesLiees = (t: string) => insecables(t).replace(/(\d) (%|Md€|M€|€)/g, `$1${NB}$2`);
const pct = (v: number) => `${frNum(v, 1)}${NB}%`;

type Ligne = { code: string; nom: string; md: number; part_pct: number };

const TERME_PAR_CODE: Record<string, keyof typeof TERMES> = { S13112: 'ODAC', csg: 'CSG' };

function Nom({ l }: { l: Ligne }) {
  const t = TERME_PAR_CODE[l.code];
  return t ? <Terme t={t}>{l.nom}</Terme> : <>{l.nom}</>;
}

function Barres({ titre, lignes }: { titre: string; lignes: Ligne[] }) {
  const max = Math.max(...lignes.map((l) => l.part_pct));
  return (
    <>
      <h3 className="ui-dette__groupe">{titre}</h3>
      <ul className="ui-parts ui-parts--egal">
        {lignes.map((l) => (
          <li key={l.code} className="ui-parts__row">
            <span className="ui-parts__name"><Nom l={l} /></span>
            <span className="ui-parts__bar" aria-hidden="true"><span style={{ width: `${max > 0 ? (Math.max(0, l.part_pct) / max) * 100 : 0}%` }} /></span>
            <span className="ui-parts__val tnum">{md(l.md)}</span>
            <span className="ui-parts__pct tnum">{pct(l.part_pct)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function PrelevementsObligatoires() {
  const d = data;
  const beneficiaires = d.par_beneficiaire.lignes;
  const postes = d.par_poste.lignes;
  const etat = beneficiaires.find((b) => b.code === 'S13111');
  const autres = postes.find((p) => p.code === 'autres');
  const dec = autres?.decomposition;
  const p = d.par_poste;

  return (
    <Card className="ui-dette" id="prelevements" kicker="Toutes administrations publiques"
      title={`En ${d.annee}, les prélèvements obligatoires atteignent ${frNum(d.total_md, 1)}${NB}Md€ (${frNum(d.pct_pib, 1)}${NB}% du PIB)`}
      desc={<>Le ticket plus haut ne montre que les recettes de l’État. Les <Terme t="prélèvements obligatoires">prélèvements obligatoires</Terme> comptent tous les impôts et cotisations reçus par la Sécurité sociale, l’État, les collectivités locales, les <Terme t="ODAC">organismes de l’État (ODAC)</Terme> et l’Union européenne.</>}>
      <p className="ui-dette__intro">
        {etat && <>L’État n’en reçoit que {md(etat.md)}, soit {pct(etat.part_pct)}. </>}
        Chiffres {d.annee}, compte {d.statut}, en comptabilité nationale (Insee).
      </p>
      <Barres titre="Qui reçoit cet argent ?" lignes={beneficiaires} />
      <Barres titre="Quels impôts et cotisations ?" lignes={postes} />
      <p className="ui-hero__src">L’impôt sur le revenu ({md(postes.find((x) => x.code === 'ir')!.md)}) et l’impôt sur les sociétés ({md(postes.find((x) => x.code === 'is')!.md)}) sont affichés avant crédits d’impôt (déduits dans « Autres prélèvements »).</p>
      <CalculPerimetre>
        <p>Chiffres {d.annee} : compte {d.statut} de l’Insee, qui pourra être révisé. Les bénéficiaires sont comptés après les transferts d’impôts entre administrations.</p>
        {etat && <p>Le haut du ticket montre les recettes de l’État prévues par le budget, sur une autre année et un autre périmètre. Ici, en {d.annee}, l’État reçoit {md(etat.md)} sur {md(d.total_md)} de prélèvements obligatoires, soit {pct(etat.part_pct)} ; le reste va surtout à la Sécurité sociale et aux collectivités.</p>}
        <p>L’impôt sur le revenu et l’impôt sur les sociétés sont comptés avant crédits d’impôt. Après crédits d’impôt : {md(p.impot_sur_le_revenu_net_credits_md)} pour l’impôt sur le revenu, {md(p.impot_sur_les_societes_net_credits_md)} pour l’impôt sur les sociétés.</p>
        {autres && dec && <p>« Autres prélèvements » est un solde : {md(dec.autres_impots_bruts_md)} d’autres impôts (taxe foncière, taxes sur l’énergie, droits de succession, etc.), moins {md(dec.credits_impot_md)} de crédits d’impôt et {md(dec.impots_et_cotisations_non_collectes_md)} d’impôts et cotisations non recouvrés, soit {md(autres.md)}.</p>}
        <p>{unitesLiees(d.notes_perimetre[0])} {unitesLiees(d.notes_perimetre[4])}</p>
      </CalculPerimetre>
      <p className="ui-hero__src">Sources : Insee, comptes nationaux, <a href={d.par_beneficiaire.source_url}>tableau 3.216</a> (bénéficiaires) et <a href={d.par_poste.source_url}>tableau 3.217</a> (impôts et cotisations), {d.annee}, compte {d.statut} ; contrôle croisé : <a href={d.controle_croise.source_url}>FIPECO</a>. <a href={href('/methode/')}>Méthode</a>. Script : <code>data/prelevements/build_prelevements.py</code></p>
    </Card>
  );
}
