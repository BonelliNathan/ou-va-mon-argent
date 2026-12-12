// Table des pages : chemin, vue, titre, description, indexation. Lu aussi par scripts/prerender.mjs (Node) ;
// seuls imports : les JSON des niches et des retraites, pour que les descriptions de ces pages suivent les données.
import niches from './data/niches.json' with { type: 'json' };
import retraites from './data/retraites.json' with { type: 'json' };
export type Page = 'accueil' | 'recap' | 'niches' | 'retraites' | 'deputes' | 'eurodeputes' | 'europe' | 'aide' | 'marches' | 'prix' | 'argent' | 'methode' | 'questions' | 'donnees' | 'accessibilite' | 'facile' | 'introuvable';
export type RouteDef = {
  path: string;
  page: Page;
  mode: 'simple' | 'detaille';
  title: string;
  description: string;
  /** Chemin canonique si différent du chemin (variante non indexée). */
  canonical?: string;
  /** Fichiers JSON nécessaires au premier rendu. */
  data: string[];
  /** Image Open Graph propre à la page (public/og/, générée par scripts/og-pages.mjs) ; sinon og-image.png. */
  og?: string;
};

const SITE = 'Où va mon argent';
/** Année du PLF citée dans niches.json (« PLF 2026 (prévision) » → « 2026 »). */
const ANNEE_NICHES = niches.meta.annee.match(/\d{4}/)?.[0] ?? '';

export const ROUTES: RouteDef[] = [
  { path: '/', page: 'accueil', mode: 'simple', data: ['simulateur.json'],
    title: `Où va mon argent ? L’argent public français expliqué, chiffre par chiffre · ${SITE}`,
    description: 'Combien dépensent l’État, la Sécurité sociale et les collectivités, où va ton impôt, l’aide à l’étranger, les marchés publics : des chiffres officiels, sourcés et expliqués simplement.' },
  { path: '/ticket-de-la-france/', page: 'recap', mode: 'simple', data: ['simulateur.json'],
    title: `Le ticket de la France : recettes, dépenses, déficit, dette, Europe et aide en un coup d’œil · ${SITE}`,
    description: 'Tout le site sur un ticket de caisse : ce que l’État encaisse, ce qu’il dépense par mission, le déficit et la dette, l’Union européenne, l’aide à l’étranger et les achats publics, avec un lien vers chaque page détaillée.' },
  { path: '/niches-fiscales/', page: 'niches', mode: 'simple', data: [],
    title: `Niches fiscales : ce que l’État renonce à encaisser, les plus grosses en 2026 · ${SITE}`,
    description: `Les dépenses fiscales (niches) coûtent environ ${Math.round(niches.total_meur / 1000)} Md€ de recettes en ${ANNEE_NICHES} d’après le projet de loi de finances : coût total, plus grosses niches, qui en profite, avec la source (Budget vert PLF ${ANNEE_NICHES}).` },
  { path: '/retraites/', page: 'retraites', mode: 'simple', data: [],
    title: `Retraites : ce qu’elles coûtent, le lien avec la dette, répartition et capitalisation · ${SITE}`,
    description: `Les retraites ont coûté ${String(retraites.poids.depenses_md).replace('.', ',')} Md€ en ${retraites.poids.annee} selon le COR : poids dans les dépenses publiques, trois lectures du déficit, cotisants par retraité, systèmes étrangers (OCDE), bourse sur longue période et simulateur pédagogique.` },
  { path: '/deputes/', page: 'deputes', mode: 'simple', data: ['simulateur.json'],
    title: `Ce que coûte un député : salaire, avantages, hémicycle et participation aux votes · ${SITE}`,
    description: 'Indemnité, dotation de frais, collaborateurs, transports, retraite d’un député en 2026 (Assemblée nationale), l’hémicycle des 577 sièges par groupe politique, et la participation de chaque député aux scrutins publics et aux commissions.' },
  { path: '/eurodeputes/', page: 'eurodeputes', mode: 'simple', data: [],
    title: `Eurodéputés élus en France : salaire, moyens, groupes, votes et présence · ${SITE}`,
    description: 'Salaire et moyens d’un député européen, groupes des élus en France, votes par appel nominal et registre de présence, d’après le Parlement européen et les actes publiés.' },
  { path: '/aide/', page: 'aide', mode: 'simple', og: 'og/aide.png', data: ['aide-app.json', 'simulateur.json'],
    title: `Aide publique au développement de la France : où va l’argent ? · ${SITE}`,
    description: 'Ce que la France paie pour l’aide au développement, en direct ou via les organisations internationales et l’Union européenne, d’après l’OCDE (2024). Dons et prêts séparés, chiffres sourcés.' },
  { path: '/aide/detaille/', page: 'aide', mode: 'detaille', og: 'og/aide.png', data: ['aide-app.json', 'simulateur.json'],
    title: `Aide au développement de la France par pays, Ukraine, Maghreb, UE : les tableaux · ${SITE}`,
    description: 'Tableaux détaillés de l’aide publique au développement de la France en 2024 : par pays, régions OCDE, Maghreb, Ukraine, Israël et Palestine, Union européenne, organisations multilatérales.' },
  { path: '/marches/', page: 'marches', mode: 'simple', og: 'og/marches.png', data: ['offre-unique.json'],
    title: `Marchés publics : quels acheteurs reçoivent une seule offre ? · ${SITE}`,
    description: 'Part des marchés publics français attribués avec une seule offre, par acheteur, d’après les données essentielles de la commande publique (DECP 2025).' },
  { path: '/marches/detaille/', page: 'marches', mode: 'detaille', og: 'og/marches.png', data: ['offre-unique.json'],
    title: `Offre unique dans les marchés publics : tableau par acheteur et par procédure · ${SITE}`,
    description: 'Tableau complet des acheteurs publics et de leur taux d’offre unique (DECP 2025), par procédure et par système de publication, avec les limites des données.' },
  { path: '/prix/', page: 'prix', mode: 'simple', og: 'og/prix.png', data: ['prix-unitaires.json'],
    title: `Combien coûte une chaise d’école ? Prix unitaires des marchés publics · ${SITE}`,
    description: 'Prix unitaires de mobilier scolaire relevés dans des pièces de marchés publics, avec la source de chaque ligne et les limites de comparaison.' },
  { path: '/prix/detaille/', page: 'prix', mode: 'detaille', og: 'og/prix.png', canonical: '/prix/', data: ['prix-unitaires.json'],
    title: `Prix unitaires des marchés publics : méthode et limites · ${SITE}`,
    description: 'Prix unitaires relevés dans des pièces de marchés publics : tableau complet, méthode et limites de comparaison.' },
  { path: '/mon-argent/', page: 'argent', mode: 'simple', og: 'og/mon-argent.png', data: ['simulateur.json'],
    title: `Simulateur : tout ce que tu paies à l’État, cotisations, impôt, TVA et taxes · ${SITE}`,
    description: 'Réponds à 6 questions : cotisations, CSG, impôt sur le revenu, TVA, taxes sur le carburant et le tabac, taxe foncière. Le ticket additionne tout ce que tu paies en 2026 et montre où va ton impôt. Rien n’est envoyé.' },
  { path: '/mon-argent/detaille/', page: 'argent', mode: 'detaille', og: 'og/mon-argent.png', canonical: '/mon-argent/', data: ['simulateur.json'],
    title: `Simulateur détaillé : salarié, fonctionnaire, micro-entrepreneur, propriétaire, investisseur · ${SITE}`,
    description: 'Version détaillée du simulateur (11 questions) : statut, taille de l’entreprise, résidence secondaire, placements, loyers, assurances. Chaque ligne cite sa source ; « Je ne sais pas » prend une moyenne nationale.' },
  { path: '/europe/', page: 'europe', mode: 'simple', og: 'og/europe.png', data: ['simulateur.json'],
    title: `France et Union européenne : ce que la France verse, ce qui revient, le solde net · ${SITE}`,
    description: 'En 2025, la France a versé 25,9 Md€ au budget de l’Union européenne et l’UE a dépensé 16,4 Md€ en France : solde net de −9,5 Md€, 2e contributeur net. Par habitant, par politique, avec les sources (Jaune budgétaire PLF 2027).' },
  { path: '/methode/', page: 'methode', mode: 'simple', data: [],
    title: `Méthode : d’où viennent les chiffres et comment ils sont calculés · ${SITE}`,
    description: 'Sources, calculs et limites : aide au développement (OCDE), marchés publics (DECP), prix unitaires, simulateur d’impôt (barème 2026), voté et dépensé 2025, dépense publique (Insee).' },
  { path: '/questions-frequentes/', page: 'questions', mode: 'simple', data: [],
    title: `Questions fréquentes sur l’argent public · ${SITE}`,
    description: 'Où va mon impôt sur le revenu ? Combien la France donne-t-elle à l’étranger ? Qu’est-ce qu’un marché à offre unique ? Réponses courtes et sourcées.' },
  { path: '/donnees/', page: 'donnees', mode: 'simple', data: [],
    title: `Données ouvertes à télécharger (JSON, CSV) · ${SITE}`,
    description: 'Téléchargez les données du site : aide au développement, marchés à offre unique, prix unitaires, budget de l’État 2026. Source, date et licence de chaque fichier.' },
  { path: '/accessibilite/', page: 'accessibilite', mode: 'simple', data: [],
    title: `Déclaration d’accessibilité · ${SITE}`,
    description: 'État d’accessibilité du site Où va mon argent au regard du RGAA 4.1 : non audité officiellement, partiellement conforme d’après nos tests.' },
  { path: '/lecture-facile/', page: 'facile', mode: 'simple', data: ['simulateur.json'],
    title: `Où va l’argent public ? En facile à lire · ${SITE}`,
    description: 'Le site Où va mon argent expliqué en facile à lire et à comprendre (FALC) : des phrases courtes et des mots simples.' },
];

export const NOT_FOUND: RouteDef = {
  path: '/404.html', page: 'introuvable', mode: 'simple', data: [],
  title: `Page introuvable · ${SITE}`, description: 'Cette page n’existe pas.',
};

/** Chemin de la vue d'un sujet dans un mode donné. */
export function pathOf(page: Page, mode: 'simple' | 'detaille' = 'simple'): string {
  const slug: Partial<Record<Page, string>> = { aide: 'aide', marches: 'marches', prix: 'prix', argent: 'mon-argent' };
  const s = slug[page];
  if (s) return mode === 'detaille' ? `/${s}/detaille/` : `/${s}/`;
  return ROUTES.find((r) => r.page === page)?.path ?? '/';
}

/** « /aide » ou « /aide/ » ou « /aide/index.html » → route ; sinon page introuvable. */
export function findRoute(path: string): RouteDef {
  let p = path.replace(/index\.html$/, '');
  if (!p.endsWith('/')) p += '/';
  return ROUTES.find((r) => r.path === p) ?? NOT_FOUND;
}

/** Anciennes adresses « #aide/detaille », « #argent »… → nouveau chemin (les ancres de section ne sont pas touchées). */
export function legacyHash(hash: string): string | null {
  const m = hash.match(/^#(aide|marches|prix|argent)(\/detaille)?$/);
  if (!m) return null;
  return pathOf(m[1] === 'argent' ? 'argent' : (m[1] as Page), m[2] ? 'detaille' : 'simple');
}

export const indexable = (r: RouteDef) => !r.canonical && r.page !== 'introuvable';

const LICENCE_ETALAB = 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/';
const AUTEUR = { '@type': 'Person', name: 'Nathan Bonelli', url: 'https://github.com/BonelliNathan' };

/** Données structurées schema.org de la page (WebSite partout, Dataset par sujet, WebApplication pour le simulateur). */
export function jsonLd(r: RouteDef, siteUrl: string): object[] {
  const url = siteUrl + (r.canonical ?? r.path);
  const out: object[] = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: siteUrl + '/', inLanguage: 'fr-FR', description: 'Suivre l’argent public français, chiffre par chiffre, source par source.' }];
  const ds = (name: string, description: string, file: string, isBasedOn: string, temporalCoverage: string, license: string) => ({
    '@context': 'https://schema.org', '@type': 'Dataset', name, description, url, creator: AUTEUR, license, isBasedOn, temporalCoverage, inLanguage: 'fr-FR',
    isAccessibleForFree: true,
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${siteUrl}/${file}` }],
  });
  if (r.page === 'aide') out.push(ds('Aide publique au développement de la France par pays et par canal (OCDE, 2024)',
    'Versements nets d’aide publique au développement de la France en 2024, en millions de dollars US courants, par pays receveur, par région OCDE et par canal (bilatéral, multilatéral), avec les packs Maghreb, Ukraine, Israël et territoires palestiniens, Union européenne et Facilité européenne pour la paix. Extraction de l’API SDMX de l’OCDE (tables DAC2A, DAC3A, DAC1), conversion en euros par habitant avec les taux BCE et la population INSEE.',
    'aide-app.json', 'https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V', '2015/2024', 'https://www.oecd.org/en/about/terms-conditions.html'));
  if (r.page === 'marches') out.push(ds('Marchés publics français attribués avec une seule offre, par acheteur (DECP 2025)',
    'Taux de marchés publics attribués avec une seule offre en 2025, par acheteur (au moins 50 marchés à nombre d’offres connu), par procédure et par système de publication, calculé à partir des données essentielles de la commande publique (DECP). Un taux élevé n’est pas une preuve d’irrégularité.',
    'offre-unique.json', 'https://data.economie.gouv.fr/explore/dataset/decp-2022-marches-valides/', '2025', LICENCE_ETALAB));
  if (r.page === 'prix') out.push(ds('Prix unitaires de mobilier scolaire relevés dans des marchés publics',
    'Prix unitaires hors taxes de chaises, tables et bureaux scolaires recopiés depuis des pièces de marchés publics publiées par les acheteurs (bordereaux de prix, devis), avec la source et les limites de chaque ligne. Très petit échantillon, non statistique.',
    'prix-unitaires.json', 'https://data.economie.gouv.fr/explore/dataset/decp-2022-marches-valides/', '2019/2025', LICENCE_ETALAB));
  if (r.page === 'argent') {
    out.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Où va mon argent ? Simulateur', url, applicationCategory: 'FinanceApplication', operatingSystem: 'Tout navigateur web', inLanguage: 'fr-FR', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, creator: AUTEUR,
      description: 'Additionne ce qu’un foyer paie à la puissance publique en 2026 : cotisations, CSG, impôt sur le revenu, TVA, taxes sur le carburant, le tabac et les assurances, taxe foncière, prélèvements sur les placements ; puis répartit l’impôt entre les missions du budget de l’État. Calcul dans le navigateur, rien n’est enregistré.' });
    out.push(ds('Budget général de l’État 2026 : crédits de paiement par mission (LFI 2026, état B)',
      'Crédits de paiement votés pour 2026 par mission du budget général de l’État (loi n° 2026-103 du 19 février 2026 de finances pour 2026, état B), utilisés pour répartir un montant d’impôt au prorata, hors mission Remboursements et dégrèvements.',
      'simulateur.json', 'https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance', '2026', LICENCE_ETALAB));
  }
  return out;
}
