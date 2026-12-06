// Textes des info-bulles de /aide/ : un contenu propre à chaque ligne (ce que c'est, ce que ça recouvre, rang, évolution).
// Les chiffres sont calculés depuis public/aide-app.json (OCDE DAC1 / DAC2A, M $) ; les descriptions restent qualitatives.
import { frNum } from './format';
import { remboursements, verse } from './aidePays';
import type { AideApp, Pays } from './types';

const f1 = (n: number | null | undefined) => frNum(n ?? 0, 1);

/** Organisations multilatérales : nom en français et rôle. Les noms de l'OCDE sont en anglais. */
export const MULTI: Record<string, { nom: string; role: string }> = {
  '4EU002': { nom: 'Commission européenne', role: 'La part du budget de l’UE qui aide les pays en développement. La France y contribue via le prélèvement sur recettes au profit de l’UE.' },
  '4EU003': { nom: 'Fonds européen de développement', role: 'Un fonds de l’UE dédié aux pays d’Afrique, des Caraïbes et du Pacifique, financé à part du budget de l’UE.' },
  '9OTH998': { nom: 'Autres organisations multilatérales', role: 'Un regroupement de plus petites organisations et de fonds spécialisés.' },
  '5WB002': { nom: 'Banque mondiale (IDA)', role: 'Le guichet de la Banque mondiale pour les pays les plus pauvres : prêts à taux très bas et dons pour l’eau, la santé, l’école, les routes.' },
  '1UN999': { nom: 'Autres agences de l’ONU', role: 'Des agences des Nations unies qui ne sont pas détaillées une par une ici.' },
  '5AFDB002': { nom: 'Fonds africain de développement', role: 'Le guichet de la Banque africaine de développement pour les pays africains à faible revenu.' },
  '1UN018': { nom: 'HCR (réfugiés)', role: 'L’agence de l’ONU qui protège et aide les réfugiés.' },
  '5IMF01': { nom: 'Fonds monétaire international', role: 'La part de ses opérations comptée comme aide varie fortement d’une année à l’autre.' },
  '5WB003': { nom: 'Banque mondiale (IDA, allègement de dette)', role: 'Lié à l’initiative d’allègement de la dette multilatérale des pays les plus pauvres.' },
  '1UN024': { nom: 'Programme alimentaire mondial', role: 'L’agence de l’ONU qui distribue l’aide alimentaire dans les crises et les famines.' },
  '5WBG002': { nom: 'Société financière internationale', role: 'La branche de la Banque mondiale qui finance des entreprises privées dans les pays en développement.' },
  '1UN022': { nom: 'UNRWA (réfugiés palestiniens)', role: 'L’agence de l’ONU pour les réfugiés palestiniens : écoles, santé et aide d’urgence.' },
  '5AFDB001': { nom: 'Banque africaine de développement', role: 'La banque qui prête aux États africains pour des infrastructures et des projets de développement.' },
  '1UN014': { nom: 'PNUD', role: 'Le programme de l’ONU pour le développement : gouvernance, lutte contre la pauvreté, climat.' },
  '1UN017': { nom: 'FNUAP (population)', role: 'Le fonds de l’ONU pour la santé reproductive et maternelle.' },
  '1UN004': { nom: 'FIDA (agriculture)', role: 'Le fonds de l’ONU qui finance l’agriculture des petits paysans.' },
};

export function tipMulti(data: AideApp, code: string): { nom: string; tip: string } {
  const m = data.multilaterales?.find((x) => x.code === code);
  const d = MULTI[code];
  const nom = d?.nom ?? m?.nom ?? code;
  if (!m) return { nom, tip: d?.role ?? '' };
  const a = m.net['2020'], b = m.net['2024'];
  const evo = a != null && b != null && a > 0
    ? ` Évolution : ${f1(a)} M $ en 2020, ${f1(b)} M $ en 2024 (${b >= a ? 'hausse' : 'baisse'} de ${frNum(Math.abs((b / a - 1) * 100), 0)} %).`
    : b != null ? ` En 2024 : ${f1(b)} M $.` : '';
  const classees = [...(data.multilaterales ?? [])].filter((x) => x.net_2024 != null).sort((x, y) => (y.net_2024 ?? 0) - (x.net_2024 ?? 0));
  const rang = classees.findIndex((x) => x.code === code) + 1;
  return { nom, tip: `${d?.role ?? 'Organisation à laquelle la France verse une contribution.'}${evo} Rang : ${rang} sur ${classees.length} organisations listées. Ce n’est pas un versement à un pays : l’organisation décide de l’emploi.` };
}

const REGION_TEXTE: Record<string, string> = {
  'Asie': 'Les pays d’Asie, du sous-continent indien à l’Asie du Sud-Est, classés par l’OCDE.',
  'Amérique latine': 'Les pays d’Amérique centrale et du Sud.',
  'Afrique de l’Ouest': 'Les pays d’Afrique de l’Ouest, une zone de forte présence française.',
  'Afrique de l’Est': 'Les pays d’Afrique de l’Est.',
  'Afrique australe': 'Les pays d’Afrique australe.',
  'Afrique centrale': 'Les pays d’Afrique centrale.',
  'Sahel': 'La bande semi-aride au sud du Sahara, où l’aide humanitaire est importante.',
  'Europe': 'Les pays d’Europe hors Union européenne, dont l’Ukraine. L’aide militaire à l’Ukraine n’est pas comptée ici.',
  'Moyen-Orient': 'Les pays du Moyen-Orient, dont les territoires palestiniens.',
  'Pacifique': 'Les petits États insulaires du Pacifique, dont des territoires français.',
  'Caraïbes': 'Les îles des Caraïbes, dont Haïti.',
  'Océan Indien': 'Les îles de l’océan Indien voisines des outre-mer français.',
  'Maghreb': 'Le Maroc, l’Algérie, la Tunisie, la Libye et la Mauritanie.',
  'Afrique du Nord': 'L’Égypte, classée à part par l’OCDE.',
  'Autre / non classé': 'Des pays que l’OCDE ne range dans aucune des autres zones.',
};

export function tipRegion(data: AideApp, region: string): string {
  const ps = data.pays.filter((p) => (p.region || 'Autre') === region);
  const tot = data.pays.reduce((a, p) => a + verse(p), 0);
  const v = ps.reduce((a, p) => a + verse(p), 0);
  const r = ps.reduce((a, p) => a + remboursements(p), 0);
  const top = [...ps].sort((a, b) => verse(b) - verse(a)).slice(0, 3).filter((p) => verse(p) > 0).map((p) => `${p.nom} (${f1(verse(p))} M $)`);
  const d = ps.reduce((a, p) => a + (p.dons_2024 ?? 0), 0);
  const formes = v > 0 ? ` Forme de l’aide : ${frNum((d / v) * 100, 0)} % de dons, ${frNum(100 - (d / v) * 100, 0)} % de prêts.` : '';
  return `${REGION_TEXTE[region] ?? 'Groupe de pays de la même zone.'} ${ps.length} pays.${formes} Plus gros bénéficiaires : ${top.join(', ')}. Part du versé à tous les pays : ${frNum((v / tot) * 100, 1)} %.${r > 0 ? ` La zone a aussi remboursé ${f1(r)} M $ de prêts anciens, comptés à part.` : ''}`;
}

export function tipPays(data: AideApp, p: Pays): string {
  const v = verse(p), d = p.dons_2024 ?? 0, r = remboursements(p);
  const prets = Math.max(v - d, 0);
  const classes = [...data.pays].sort((a, b) => verse(b) - verse(a));
  const rang = classes.findIndex((x) => x.code === p.code) + 1;
  const a = p.net?.['2020'], b = p.net?.['2024'];
  const evo = a != null && b != null ? ` Solde net : ${f1(a)} M $ en 2020, ${f1(b)} M $ en 2024.` : '';
  const forme = prets > 0.05 * v ? `${f1(d)} M $ de dons et ${f1(prets)} M $ de prêts` : `${f1(d)} M $, presque entièrement des dons`;
  const rem = r > 0.05 ? ` Le pays a remboursé ${f1(r)} M $ de prêts anciens (compté à part)${(p.net_2024 ?? 0) < 0 ? `, plus que ce qu’il a reçu : solde net ${f1(p.net_2024)} M $, sans que ce soit une aide négative` : ''}.` : '';
  return `${p.nom} : ${f1(v)} M $ versés en 2024, ${forme}.${rem} ${rang}e pays sur ${classes.length} par le versé.${evo}`;
}
