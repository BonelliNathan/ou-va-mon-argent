// Textes des info-bulles propres à chaque ligne : ce que c'est, ce que ça finance, et l'évolution ou le rang quand la donnée existe.
// Les descriptions sont qualitatives (rôle de la mission) ; tous les chiffres sont calculés depuis public/simulateur.json
// (LFI 2026 état B, PLRG 2025). Aucun chiffre saisi à la main ici.
import { frNum } from './format';
import { court, missionsNettes, totalNet, type Simulateur } from './budget';

/** Ce que finance chaque mission du budget général, en une phrase. Sans chiffre. */
export const MISSION_TEXTE: Record<string, { cest: string; finance: string }> = {
  'Action extérieure de l’État': { cest: 'La diplomatie : le ministère des Affaires étrangères.', finance: 'Ambassades et consulats, présence de la France dans les organisations internationales, aide aux Français de l’étranger, écoles françaises à l’étranger.' },
  'Administration générale et territoriale de l’État': { cest: 'L’administration de l’État près de chez toi.', finance: 'Préfectures et sous-préfectures, papiers d’identité, permis, titres de séjour, organisation des élections.' },
  'Agriculture, alimentation, forêt et affaires rurales': { cest: 'Le ministère de l’Agriculture.', finance: 'Soutien aux agriculteurs, sécurité sanitaire des aliments, enseignement agricole, forêts. Une grande part des aides agricoles vient du budget de l’Union européenne.' },
  'Aide publique au développement': { cest: 'La part du budget de l’État qui aide les pays en développement.', finance: 'Dons, projets et contributions à des fonds internationaux. Le détail, avec les prêts et les organisations internationales, est sur la page Aide à l’étranger.' },
  'Cohésion des territoires': { cest: 'Logement et aménagement du territoire.', finance: 'Aides au logement, hébergement d’urgence, politique de la ville.' },
  'Conseil et contrôle de l’État': { cest: 'Les institutions qui conseillent et contrôlent l’action publique.', finance: 'Conseil d’État, Cour des comptes et juridictions financières, autres instances de contrôle.' },
  'Crédits non répartis': { cest: 'Une réserve de précaution.', finance: 'Des crédits mis de côté pour des dépenses imprévues ou des mesures de salaires, répartis ensuite entre les ministères en cours d’année.' },
  'Culture': { cest: 'Le ministère de la Culture.', finance: 'Musées, monuments historiques, spectacle vivant, patrimoine, création artistique.' },
  'Défense': { cest: 'Les armées.', finance: 'Salaires des militaires, équipements (navires, avions, blindés), entretien du matériel, dissuasion nucléaire, renseignement militaire.' },
  'Direction de l’action du Gouvernement': { cest: 'Les services du Premier ministre.', finance: 'Coordination du travail du Gouvernement, cybersécurité, secrétariat général du Gouvernement.' },
  'Écologie, développement et mobilité durables': { cest: 'Transports, énergie et environnement.', finance: 'Routes, rail et transports, énergie et climat, prévention des risques, protection de la nature et de l’eau.' },
  'Économie': { cest: 'Le soutien aux entreprises et à l’activité.', finance: 'Aides aux entreprises, commerce, tourisme, statistiques publiques, contrôle de la concurrence et de la consommation.' },
  'Engagements financiers de l’État': { cest: 'Surtout les intérêts de la dette de l’État.', finance: 'Ce que l’État verse à ceux qui lui ont prêté de l’argent, plus ses garanties financières. Le remboursement du capital des emprunts n’est pas compté ici : il est financé par de nouveaux emprunts.' },
  'Enseignement scolaire': { cest: 'L’école, de la maternelle au lycée.', finance: 'Surtout les salaires des enseignants, dans le public et dans le privé sous contrat, la vie scolaire, l’accompagnement des élèves handicapés.' },
  'Gestion des finances publiques': { cest: 'Le service qui collecte les impôts.', finance: 'Les agents des impôts et des douanes, la tenue des comptes de l’État, les moyens informatiques du recouvrement.' },
  'Immigration, asile et intégration': { cest: 'La politique d’accueil et de contrôle des étrangers.', finance: 'Examen des demandes d’asile, hébergement des demandeurs d’asile, intégration, lutte contre l’immigration irrégulière.' },
  'Investir pour la France de 2030': { cest: 'Un plan d’investissement dans les technologies d’avenir.', finance: 'Soutien à l’innovation et aux filières d’avenir : énergie, santé, numérique, industrie.' },
  'Justice': { cest: 'Le ministère de la Justice.', finance: 'Tribunaux, prisons, protection judiciaire de la jeunesse, aide juridictionnelle.' },
  'Médias, livre et industries culturelles': { cest: 'Le soutien aux médias et au livre.', finance: 'Audiovisuel public (télévision et radio publiques), aide à la presse, politique du livre.' },
  'Monde combattant, mémoire et liens avec la Nation': { cest: 'Ce que l’État doit aux anciens combattants.', finance: 'Pensions et aides aux anciens combattants et à leurs familles, entretien de la mémoire des conflits.' },
  'Outre-mer': { cest: 'Le soutien aux territoires d’outre-mer.', finance: 'Aides à l’emploi et au logement, développement économique, soutien aux collectivités ultramarines.' },
  'Pouvoirs publics': { cest: 'Le fonctionnement des institutions de la République.', finance: 'Présidence de la République, Assemblée nationale, Sénat, Conseil constitutionnel.' },
  'Recherche et enseignement supérieur': { cest: 'Les universités et la recherche.', finance: 'Universités et écoles, organismes de recherche, bourses et vie étudiante.' },
  'Régimes sociaux et de retraite': { cest: 'Un coup de pouce de l’État à certaines retraites.', finance: 'L’équilibre de régimes de retraite particuliers, dont celui de certaines entreprises publiques.' },
  'Relations avec les collectivités territoriales': { cest: 'Les aides ponctuelles de l’État aux communes, départements et régions.', finance: 'Investissements locaux, aide après les catastrophes. L’essentiel des dotations aux collectivités passe par un prélèvement sur les recettes de l’État et n’apparaît pas ici.' },
  'Santé': { cest: 'Une petite partie de la santé.', finance: 'Aide médicale de l’État, prévention, sécurité sanitaire, indemnisation. La grande dépense de santé (hôpital, soins remboursés) est dans le budget de la Sécurité sociale, pas ici.' },
  'Sécurités': { cest: 'La sécurité des personnes et des biens.', finance: 'Police nationale, gendarmerie, secours et sécurité civile, sécurité routière.' },
  'Solidarité, insertion et égalité des chances': { cest: 'Les aides aux personnes fragiles payées par l’État.', finance: 'Prime d’activité, allocation aux adultes handicapés, aide alimentaire, protection de l’enfance, égalité entre les femmes et les hommes.' },
  'Sport, jeunesse et vie associative': { cest: 'Le soutien au sport et aux associations.', finance: 'Sport pour tous et de haut niveau, service civique, associations et éducation populaire.' },
  'Transformation et fonction publiques': { cest: 'La modernisation de l’administration.', finance: 'Formation des agents publics, projets de transformation de l’action publique.' },
  'Travail, emploi et administration des ministères sociaux': { cest: 'La politique de l’emploi.', finance: 'Aides à l’embauche et à l’apprentissage, formation professionnelle, accompagnement des chômeurs. L’indemnisation du chômage est financée à part, par les cotisations.' },
};

export type InfoMission = { nom: string; cest: string; finance: string; rang: string; evolution: string | null; montantMd: string; partPct: string };

/** Info-bulle d'une mission : rôle, rang parmi les missions, évolution 2025 → 2026 quand la mission existe dans les deux jeux de données. */
export function infoMission(sim: Simulateur, nom: string): InfoMission {
  const lignes = missionsNettes(sim).sort((a, b) => b.cp - a.cp);
  const i = lignes.findIndex((m) => m.nom === nom);
  const m = lignes[i];
  const tot = totalNet(sim);
  const t = MISSION_TEXTE[nom] ?? { cest: court(nom) + '.', finance: 'Mission du budget général de l’État.' };
  const ex = sim.execution_2025?.missions.find((x) => x.nom === nom);
  let evolution: string | null = null;
  if (ex && ex.vote > 0 && m) {
    const v = (m.cp / ex.vote - 1) * 100;
    const sens = Math.abs(v) < 0.5 ? 'à peu près stable' : v > 0 ? `en hausse de ${frNum(v, 1)} %` : `en baisse de ${frNum(-v, 1)} %`;
    evolution = `Crédits 2026 : ${frNum(m.cp / 1e9, 1)} Md€, contre ${frNum(ex.vote / 1e9, 1)} Md€ votés pour 2025 : ${sens}. En 2025, ${frNum(ex.depense / 1e9, 1)} Md€ ont été réellement dépensés.`;
  }
  return {
    nom, cest: t.cest, finance: t.finance,
    rang: m ? `${i + 1}${i === 0 ? 'er' : 'e'} poste sur ${lignes.length}` : '',
    evolution, montantMd: m ? frNum(m.cp / 1e9, 1) : '', partPct: m ? frNum((m.cp / tot) * 100, 1) : '',
  };
}

/** Les trois plus gros postes, pour le message clé du graphique. */
export function troisPremiers(sim: Simulateur, montant: number): { nom: string; euros: number }[] {
  const tot = totalNet(sim);
  return missionsNettes(sim).sort((a, b) => b.cp - a.cp).slice(0, 3).map((m) => ({ nom: court(m.nom), euros: (montant * m.cp) / tot }));
}
