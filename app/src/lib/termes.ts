// Petit glossaire : définitions courtes, dans les mots de la page « Facile à lire » (app/content/lecture-facile.md).
export const TERMES = {
  APD: 'Aide publique au développement : l’argent que la France donne ou prête aux pays pauvres, compté par l’OCDE.',
  OCDE: 'Organisation de coopération et de développement économiques : un groupe de 38 pays qui publie des chiffres comparables.',
  LFI: 'Loi de finances initiale : le budget de l’État voté par le Parlement pour l’année.',
  PLRG: 'Projet de loi sur les résultats de la gestion : le bilan de ce que l’État a vraiment dépensé dans l’année.',
  HT: 'Hors taxes : le prix sans la TVA.',
  TTC: 'Toutes taxes comprises : le prix avec la TVA.',
  DECP: 'Données essentielles de la commande publique : la liste officielle des achats publics.',
  SPMC: 'Sans publicité ni mise en concurrence : l’acheteur s’adresse directement à une entreprise, sans appel d’offres.',
  'Md€': 'Milliard d’euros : mille millions d’euros.',
  'M $': 'Million de dollars américains.',
  'PSR-UE': 'Prélèvement sur recettes au profit de l’Union européenne : la part des recettes de l’État français versée au budget de l’UE, avant le budget de l’État.',
} as const;
export type Terme = keyof typeof TERMES;
