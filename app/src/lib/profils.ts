// Profils d'exemple du simulateur (« Essayer avec un profil »). Montants sourcés, consultés le 4 déc. 2026 :
// - Smic temps plein : 22 768,20 € brut par an (1 897,35 € par mois), 18 023,34 € net,
//   service-public.fr, https://www.service-public.gouv.fr/particuliers/vosdroits/F2300 (copie : data/simulateur/service-public-smic-F2300.html)
// - Salaire net médian du privé : 2 190 € net par mois en équivalent temps plein (2024),
//   Insee Première n° 2079, https://www.insee.fr/fr/statistiques/8657156 (copie : data/simulateur/insee-ip2079-salaires-prive-2024.html)
//   Le brut correspondant est recalculé avec nos taux de cotisations (estimation).
// - Cadre à 80 000 € brut par an : montant d'exemple demandé, pas une statistique.
import { brutPourNetAnnuel, type Situation } from './impot';
import { frNum } from './format';

export type Profil = { id: string; label: string; detail: string; situation: Situation; enfants: number; bruts: number[] };

const BRUT_MEDIAN = brutPourNetAnnuel(2190 * 12);

export const PROFILS: Profil[] = [
  { id: 'smic', label: 'Seul, au Smic', detail: 'Célibataire, sans enfant, Smic temps plein (22\u202f768 € brut par an, service-public.fr)', situation: 'seul', enfants: 0, bruts: [22768.2] },
  { id: 'median', label: 'Couple + 2 enfants', detail: `Couple, 2 enfants, chacun au salaire médian du privé (2\u202f190 € net par mois, Insee 2024, soit environ ${frNum(BRUT_MEDIAN)} € brut par an)`, situation: 'couple', enfants: 2, bruts: [BRUT_MEDIAN, BRUT_MEDIAN] },
  { id: 'cadre', label: 'Cadre, 80\u202f000 €', detail: 'Célibataire, sans enfant, 80\u202f000 € brut par an (exemple)', situation: 'seul', enfants: 0, bruts: [80000] },
];
