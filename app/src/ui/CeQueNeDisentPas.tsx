// Encadré « Ce que ces chiffres ne disent pas » : 2 ou 3 constats factuels, sans chiffre, sur ce que les données ne permettent pas de conclure.
// Même style que l'encadré de la page Députés (Callout « warn »).
import type { ReactNode } from 'react';
import { Callout } from './index';

export function CeQueNeDisentPas({ children }: { children: ReactNode }) {
  return (
    <div className="ui-nedisentpas-bloc">
    <Callout tone="warn">
      <strong>Ce que ces chiffres ne disent pas.</strong>
      <ul className="ui-nedisentpas">{children}</ul>
    </Callout>
    </div>
  );
}
