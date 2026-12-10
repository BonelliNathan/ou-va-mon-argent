// Encadré « L'essentiel » : exactement trois phrases courtes en tête du mode simple, pour un lecteur novice.
// Les phrases viennent de la page (chiffres lus dans les données) ; ce composant ne porte que la mise en forme.
import type { ReactNode } from 'react';

export function Essentiel({ phrases }: { phrases: [ReactNode, ReactNode, ReactNode] }) {
  return (
    <section className="ui-card ui-essentiel" aria-labelledby="essentiel-titre">
      <h2 id="essentiel-titre" className="ui-essentiel__titre">L’essentiel</h2>
      <ul className="ui-essentiel__liste">
        {phrases.map((phrase, i) => <li key={i}>{phrase}</li>)}
      </ul>
    </section>
  );
}
