// Marqueurs {{section.clé}} des réponses de app/content/questions-frequentes.md : les chiffres viennent de
// src/data/faq-chiffres.json (data/faq/build_faq_chiffres.py), jamais du texte. Un marqueur inconnu fait échouer le rendu.
import faq from '../data/faq-chiffres.json' with { type: 'json' };
import { frNum } from './format.ts';

const NB = '\u00a0';
const pct = (n: number, d = 0) => `${frNum(n, d)}${NB}%`;
const mdEur = (n: number, d = 1) => `${frNum(n, d)}${NB}Md€`;
const eur = (n: number, d = 0) => `${frNum(n, d)}${NB}€`;
/** Part d'un total de 100 € : « 42 € » (arrondie à l'euro). */
const surCent = (n: number) => eur(n);
const trimestre = (periode: string) => {
  const [annee, t] = periode.split('-Q');
  return `${t}${t === '1' ? 'er' : 'e'}${NB}trimestre ${annee}`;
};

const { prelevements: po, depense_publique: dp, etat, dette, retraites: ret, niches, deputes: dep } = faq;

export const MARQUEURS: Record<string, string> = {
  'dp.annee': String(dp.annee),
  'dp.protection_sociale': surCent(dp.pct_protection_sociale),
  'dp.sante': surCent(dp.pct_sante),
  'dp.enseignement': surCent(dp.pct_enseignement),
  'dp.affaires_economiques': surCent(dp.pct_affaires_economiques),
  'dp.services_generaux': surCent(dp.pct_services_generaux),
  'dp.defense': surCent(dp.pct_defense),
  'dp.ordre_securite': surCent(dp.pct_ordre_securite),
  'dp.total': mdEur(dp.total_md, 0),
  'dp.secu_md': mdEur(dp.securite_sociale_md, 0),
  'dp.secu_pct': pct(dp.pct_securite_sociale),
  'po.annee': String(po.annee),
  'po.total': mdEur(po.total_md),
  'po.pct_pib': pct(po.pct_pib, 1),
  'po.secu': surCent(po.pct_securite_sociale),
  'po.etat': surCent(po.pct_etat),
  'po.collectivites': surCent(po.pct_collectivites),
  'po.autres': surCent(po.pct_autres),
  'po.tva_md': mdEur(po.tva_md),
  'po.tva_eur': surCent(po.pct_tva),
  'po.ir_md': mdEur(po.ir_md),
  'po.ir_eur': surCent(po.pct_ir),
  'po.csg_eur': surCent(po.pct_csg),
  'po.cotisations_eur': surCent(po.pct_cotisations),
  'po.secu_cotisations': surCent(po.secu_pct_cotisations),
  'po.secu_impots': surCent(po.secu_pct_impots),
  'etat.annee': String(etat.annee),
  'etat.depenses': mdEur(etat.depenses_md),
  'etat.recettes': mdEur(etat.recettes_md),
  'etat.couvert': pct(etat.pct_couvert_par_recettes, 1),
  'etat.deficit': mdEur(etat.deficit_a_financer_md),
  'dette.md': mdEur(dette.md),
  'dette.pct_pib': pct(dette.pct_pib, 1),
  'dette.periode': trimestre(dette.periode),
  'dette.population': `${frNum(dette.population / 1e6, 1)}${NB}millions`,
  'dette.population_annee': dette.population_date.slice(0, 4),
  'dette.par_habitant': eur(dette.par_habitant_eur),
  'retraites.annee': String(ret.annee),
  'retraites.depenses': mdEur(ret.depenses_md),
  'retraites.pct_pib': pct(ret.pct_pib, 1),
  'retraites.pct_depenses_publiques': pct(ret.pct_depenses_publiques, 1),
  'niches.annee': niches.annee,
  'niches.total': mdEur(niches.total_md),
  'niches.pct_12': pct(niches.pct_12_premieres),
  'niches.n_top': String(niches.n_top),
  'deputes.annee': dep.annee,
  'deputes.brut_mensuel': eur(dep.brut_mensuel, 2),
  'deputes.net_mensuel': eur(dep.net_mensuel, 2),
  'deputes.brut_annuel': eur(dep.brut_annuel, 0),
  'deputes.dfp': eur(dep.dfp_mensuelle_metropole, 2),
  'deputes.credit_collaborateurs': eur(dep.credit_collaborateurs_mensuel, 0),
  'deputes.collaborateurs_max': String(dep.collaborateurs_max),
};

const MARQUEUR = /\{\{([a-z_.0-9]+)\}\}/g;

/** Remplace chaque {{section.clé}} par sa valeur formatée ; une clé inconnue est une erreur, pas un trou dans la page. */
export function remplirMarqueurs(source: string): string {
  return source.replace(MARQUEUR, (_m, cle: string) => {
    const valeur = MARQUEURS[cle];
    if (valeur === undefined) throw new Error(`Marqueur inconnu dans le texte : {{${cle}}}`);
    return valeur;
  });
}
