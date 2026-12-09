// Votes de l'Assemblée sur les budgets de l'État, nom par nom. Données : src/data/votes-budget.json (data/deputes/build_votes_budget.py).
// Faits seulement : décompte officiel, noms par ordre alphabétique, aucun classement.
import { frNum } from '../lib/format';
import { dateFr } from '../lib/deputes';
import { Terme } from '../ui';
import data from '../data/votes-budget.json';

type Position = 'pour' | 'contre' | 'abstention';
type Scrutin = {
  numero: number; date: string; annee_budget: number; partie: 'ensemble' | 'premiere_partie';
  solennel: boolean; adopte: boolean; votants_total: number; url: string;
  decompte: Record<Position, number>;
  noms: Record<Position | 'non_votant', [nom: string, groupe: string][]>;
  mises_au_point: [nom: string, position: string][];
};

const SCRUTINS = data.scrutins as unknown as Scrutin[];
const ENSEMBLE = data.meta.scrutins_ensemble_par_annee as Record<string, number>;
const SIEGES = data.meta.sieges;
const ANNEES_SANS_VOTE_FINAL = Object.entries(ENSEMBLE).filter(([, n]) => n === 0).map(([a]) => a);
const LIBELLE: Record<Position, string> = { pour: 'Pour', contre: 'Contre', abstention: 'Abstention' };
const POSITIONS: Position[] = ['pour', 'contre', 'abstention'];

function listeFr(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

/** Noms regroupés par groupe politique, groupes par ordre alphabétique de sigle, noms dans l'ordre reçu (alphabétique). */
function parGroupe(noms: [string, string][]): [string, string[]][] {
  const m = new Map<string, string[]>();
  for (const [nom, g] of noms) m.set(g, [...(m.get(g) ?? []), nom]);
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b, 'fr'));
}

function Noms({ s }: { s: Scrutin }) {
  return (
    <details className="ui-disclosure vb-noms">
      <summary>Qui a voté quoi</summary>
      {POSITIONS.filter((p) => s.noms[p].length > 0).map((p) => (
        <div key={p}>
          <h4 className="vb-pos">{LIBELLE[p]} ({frNum(s.noms[p].length, 0)})</h4>
          {parGroupe(s.noms[p]).map(([g, noms]) => (
            <p key={g} className="vb-liste"><strong>{g} ({frNum(noms.length, 0)})</strong> : {noms.join(', ')}</p>
          ))}
        </div>
      ))}
      {s.mises_au_point.length > 0 && (
        <p className="dp-petit">
          <Terme t="mise au point">Mises au point</Terme> après le vote, sans effet sur le résultat : {s.mises_au_point.map(([nom, pos]) => `${nom} (voulait voter ${pos === 'abstention' ? 's’abstenir' : pos})`).join(', ')}.
        </p>
      )}
    </details>
  );
}

function CarteScrutin({ s }: { s: Scrutin }) {
  const objet = s.partie === 'ensemble' ? 'L’ensemble du budget' : 'La première partie (les recettes)';
  return (
    <article className="vb-carte">
      <h3 className="vb-titre">Budget {s.annee_budget}</h3>
      <p className="vb-resultat">{objet} : <strong>{s.adopte ? 'adoptée' : 'rejetée'}</strong> le {dateFr(s.date)}.</p>
      <ul className="vb-decompte">
        {POSITIONS.map((p) => <li key={p}><span>{LIBELLE[p]}</span> <strong className="tnum">{frNum(s.decompte[p], 0)}</strong></li>)}
      </ul>
      <p className="dp-petit">{frNum(s.votants_total, 0)} votants sur {frNum(SIEGES, 0)} sièges. <a href={s.url} target="_blank" rel="noopener noreferrer">Scrutin n°{'\u00a0'}{s.numero} sur le site de l’Assemblée</a></p>
      <Noms s={s} />
    </article>
  );
}

export function VotesBudget() {
  return (
    <section className="dp-section" aria-labelledby="vb-titre">
      <h2 id="vb-titre">Le budget de l’État a-t-il été voté ?</h2>
      <p className="dp-intro">
        Le budget de l’État passe par un <Terme t="projet de loi de finances">projet de loi de finances</Terme>. L’Assemblée vote d’abord la première partie, celle des recettes, puis le texte entier.
        {ANNEES_SANS_VOTE_FINAL.length > 0 && <> Pour les budgets {listeFr(ANNEES_SANS_VOTE_FINAL)}, aucun scrutin public de la législature ne porte sur le texte entier : la Constitution permet d’adopter un budget sans ce vote final.</>}
      </p>
      <div className="vb-grille">{SCRUTINS.map((s) => <CarteScrutin key={s.numero} s={s} />)}</div>
      <p className="dp-petit">Source : {data.meta.source.nom}, licence ouverte. Noms par ordre alphabétique de nom de famille, avec le groupe au moment du vote. Un vote par <Terme t="délégation de vote">délégation</Terme> compte au nom du député.</p>
    </section>
  );
}
