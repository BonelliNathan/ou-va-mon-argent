// Hauteur réservée du bloc « Ta part » (components/TaPart.tsx), en lignes de texte à 360 px.
// On ne réserve que si un impôt est connu : la répartition arrive après le chargement des données et ne doit pas pousser la page.
// Sans impôt, le bloc n'affiche qu'une phrase avec un lien : il ne change plus, donc rien à réserver.
const LIGNES_LIEN = 1;
const LIGNES_PHRASE_SEULE = 3;
const LIGNES_PHRASE_ET_NOTE = 6;
const LIGNES_AUTOUR_DES_MISSIONS = 5;

export function lignesReservees({ impotConnu, nbMissions, avecNote }: { impotConnu: boolean; nbMissions: number; avecNote: boolean }): number {
  if (!impotConnu) return LIGNES_LIEN;
  if (nbMissions > 1) return nbMissions + LIGNES_AUTOUR_DES_MISSIONS;
  return avecNote ? LIGNES_PHRASE_ET_NOTE : LIGNES_PHRASE_SEULE;
}
