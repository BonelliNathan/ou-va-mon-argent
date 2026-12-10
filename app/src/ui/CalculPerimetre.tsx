// Bloc dépliable « Calcul et périmètre », en bas d'une carte à chiffres (mode simple).
// <details>/<summary> natifs : clavier et lecteur d'écran fonctionnent sans JavaScript. Le contenu est celui des notes
// existantes de la carte, déplacé tel quel (rien n'est réécrit).
import type { ReactNode } from 'react';

export function CalculPerimetre({ children }: { children: ReactNode }) {
  return (
    <details className="ui-disclosure ui-calcul">
      <summary>Calcul et périmètre</summary>
      <div className="ui-calcul__corps ui-prose">{children}</div>
    </details>
  );
}
