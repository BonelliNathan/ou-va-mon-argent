// Page « Ce que coûte un député » : ticket de rémunération et d'avantages, hémicycle (577 sièges), fiche par député, groupes.
// Données : src/data/deputes.json (data/deputes/build_deputes.py : Assemblée nationale, open data et fiche de synthèse n° 7).
// Aucune note, aucun classement : ordre alphabétique, formulations factuelles (« a pris part à X scrutins sur Y »).
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { href } from '../App';
import { casseLisible, frNum } from '../lib/format';
import { Callout, Metrics, TableWrap, Terme } from '../ui';
import { Essentiel } from '../ui/Essentiel';
import { Ligne } from './Recap';
import { TaPart } from './TaPart';
import { MISSION_POUVOIRS } from '../lib/budget';
import { VotesBudget } from './VotesBudget';
import { agreger, dateFr, libCirco, libLieuCirco, nomComplet, pct, placer, siegesHemicycle, type Declarations, type Depute, type Groupe, type LigneHatvp, type MontantAnnuel, type SiegeVacant } from '../lib/deputes';
import { useJson } from '../lib/data';
import data from '../data/deputes.json';

const NB = '\u00a0';
const R = data.remuneration;
const B = R.budget_2026_meur;
const DEPUTES = data.deputes as unknown as Depute[];
const GROUPES = data.groupes as Groupe[];
const SIEGES = siegesHemicycle();
const VACANTS = (data as { vacants?: SiegeVacant[] }).vacants ?? [];
const PASTILLE_R = 4;
/** Centre sur le bord haut-droit du point. Même place sur chaque siège. */
function pastille(s: { x: number; y: number; r: number }) {
  const ang = -58 * Math.PI / 180;
  const dist = s.r * 0.92;
  return { x: s.x + Math.cos(ang) * dist, y: s.y + Math.sin(ang) * dist };
}
const PLACES = placer(DEPUTES, GROUPES);
const COULEUR = Object.fromEntries(GROUPES.map((g) => [g.code, g.couleur]));
const NOMGROUPE = Object.fromEntries(GROUPES.map((g) => [g.code, g.nom]));
const ZONE: Record<Depute['z'], string> = {
  metropole: 'élu en métropole', outre_mer: 'élu outre-mer (DOM, Saint-Martin, Saint-Barthélemy, Saint-Pierre-et-Miquelon)',
  pacifique: 'élu dans le Pacifique (Polynésie, Nouvelle-Calédonie, Wallis-et-Futuna)', hfe_europe: 'élu des Français de l’étranger (Europe)',
  hfe_hors_europe: 'élu des Français de l’étranger (hors Europe)',
};
const eur = (n: number, d = 2) => `${frNum(n, d)}${NB}€`;
const HATVP: Record<string, string> = {
  act: 'Activité déclarée', man: 'Mandat déclaré', conj: 'Conjoint', col: 'Collaborateur déclaré',
  part: 'Participation', dir: 'Dirigeant', cons: 'Consultant',
};
const moisEcoules = (jours: number) => jours / (365.25 / 12);
const meur = (n: number) => `${frNum(n, 2)}${NB}M€`;
const parAn = (n: number) => <>soit {eur(n * 12)} par an</>;
const TOTAL_BUDGET = B.indemnites + B.charges_sociales + B.credit_collaborateurs + B.dfp + B.deplacements;
const MOYENNE = (TOTAL_BUDGET * 1e6) / data.meta.sieges;


/** Montants d'une ligne HATVP : une ligne par année, l'année partielle signalée à côté. */
function MontantsParAnnee({ ys, brutNet }: { ys: MontantAnnuel[]; brutNet?: string }) {
  return (
    <>
      <p className="dp-fiche__petit">{brutNet ? `Montants ${brutNet.toLowerCase()}s par année` : 'Montants par année'}</p>
      <ul className="dp-decl__annees">
        {ys.map(([annee, montant, partielle]) => (
          <li key={annee}>
            <span>{annee}{partielle ? <span className="dp-fiche__petit"> · année partielle possible</span> : null}</span>
            <span className="tnum">{eur(montant)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Ligne HATVP : une évaluation de participation n'est pas un revenu. */
function LigneDeclaration({ h }: { h: LigneHatvp }) {
  const typ = HATVP[h.k] || h.k;
  const nonRevenu = h.k === 'part' && h.t.includes('évaluation déclarée') ? '. Ce n’est pas un revenu' : '';
  return (
    <div className="dp-decl">
      <p className="dp-fiche__fait">{typ} : {casseLisible(h.t)}{nonRevenu}.</p>
      {h.ys && <MontantsParAnnee ys={h.ys} brutNet={h.bn} />}
    </div>
  );
}

type EtatDeclarations = { data: Declarations | null; error: string | null };

function Fiche({ d, declarations }: { d: Depute | null; declarations: EtatDeclarations }) {
  if (!d) {
    return (
      <div className="dp-fiche dp-fiche--vide" aria-live="polite">
        <p className="dp-fiche__titre">Choisis un siège</p>
        <p>Clique sur un point de l’hémicycle, ou cherche un nom, pour voir la rémunération, le groupe et ce que disent les données officielles de sa participation.</p>
        <p className="dp-fiche__petit">Au clavier : Tab pour entrer dans l’hémicycle, puis les flèches gauche et droite pour passer d’un siège à l’autre, Entrée pour ouvrir la fiche.</p>
      </div>
    );
  }
  const brut = R.brut_mensuel + d.spe;
  const dfp = R.dfp_mensuelle[d.z];
  const cm = d.cm;
  const nbCm = cm ? cm[0] + cm[1] + cm[2] : 0;
  const tardif = d.debut > '2024-07-20';
  const pris = d.sol[1] + d.ord[1];
  const incompatibles = d.lo.filter((x) => x.inc);
  const transitoires = d.lo.filter((x) => x.tr);
  const autres = d.lo.filter((x) => !x.inc && !x.tr);
  const lignesHatvp = declarations.data?.[d.id] ?? [];
  return (
    <div className="dp-fiche" aria-live="polite">
      <p className="dp-fiche__titre">
        <span className="dp-puce" style={{ background: COULEUR[d.g] }} aria-hidden="true" />
        {d.civ} {nomComplet(d)}
      </p>
      <p className="dp-fiche__sous">{NOMGROUPE[d.g]} ({d.g}) · {libCirco(d)} · siège n°{NB}{d.s}</p>
      {(d.pf || d.ns || d.al?.[0]) && (
        <p className="dp-fiche__fait">
          {d.pf && <>Profession déclarée dans le fichier de l’Assemblée : {d.pf}. </>}
          {d.ns && <>Né le {dateFr(d.ns)}{d.ag != null && <> ({d.ag}{NB}ans au {dateFr(data.meta.genere)})</>}. </>}
          {d.al?.[0] != null && <>{d.al[0]} législature{d.al[0] > 1 ? 's' : ''} avec un mandat de député dans les fichiers depuis 1997{d.al[1] ? <>, la première le {dateFr(d.al[1])}</> : null}.</>}
        </p>
      )}
      <p className="dp-fiche__petit">La profession est celle du fichier, pas une vérification. L’ancienneté ne remonte pas avant juin 1997.</p>
      {incompatibles.length > 0 && (
        <Callout tone="info">
          <strong>Incompatibilité.</strong> L’article LO141-1 du code électoral rend le mandat de député incompatible avec {incompatibles.map((x) => `${x.f.toLowerCase()} (${x.l})`).join(', ')}. Le répertoire national des élus du {dateFr(data.meta.rne)} lui attribue encore {incompatibles.length > 1 ? 'ces fonctions' : 'cette fonction'}. Tant que l’incompatibilité n’est pas levée, le même article dit qu’il ne perçoit que l’indemnité parlementaire.
        </Callout>
      )}
      {transitoires.length > 0 && (
        <p className="dp-fiche__fait">Le répertoire du {dateFr(data.meta.rne)} le désigne encore comme {transitoires.map((x) => `${x.f.toLowerCase()} (${x.l})`).join(', ')}. L’article LO141-1, dans sa rédaction de 2025, dit que les dispositions sur les conseils départementaux s’appliquent à compter du prochain renouvellement général de ces conseils.</p>
      )}
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Ce que l’Assemblée lui verse</p>
        <Ligne label="Indemnité brute par mois" valeur={eur(brut)} sous={d.spe ? <>dont {eur(d.spe)} de fonction ({d.roles.join(', ').toLowerCase()})</> : <>identique pour tous les députés</>} />
        <Ligne label={<><Terme t="DFP">Dotation de frais</Terme>, par mois</>} valeur={eur(dfp)} sous={ZONE[d.z]} />
        <Ligne label={<><Terme t="crédit collaborateurs">Crédit collaborateurs</Terme></>} valeur={`≤${NB}${eur(R.credit_collaborateurs_mensuel, 0)}`} sous="plafond mensuel, payé aux collaborateurs" />
        <Ligne label="Par scrutin avec un vote à son nom" valeur={d.cv == null ? '—' : eur(d.cv)} sous={d.cv == null
          ? 'Aucun scrutin n’a de vote enregistré à son nom depuis sa prise de fonction.'
          : <>{eur(brut)} × {frNum(moisEcoules(d.jr), 1)} mois, divisé par {frNum(pris, 0)} scrutins. Calcul du site, pas un chiffre de l’Assemblée.</>} />
        <p className="dp-fiche__fait">
          {cm ? <>Présence en commission ({d.com?.replace(/^Commission (des |de la |du |de l’)?/i, '').replace(/^./, (c) => c.toUpperCase())}) : présent à <strong>{cm[0]}</strong> réunions sur {nbCm}, excusé à {cm[1]}, absent à {cm[2]}.</> : <>Pas de commission permanente (fonction de président de l’Assemblée).</>}
        </p>
      </div>
      <p className="dp-fiche__petit">Ce chiffre ne compte que les votes en séance ; le travail en commission et en circonscription n’y figure pas. Un vote à son nom peut être une procuration : le chiffre ne dit pas s’il était présent.</p>
      {(autres.length > 0 || d.rx.length > 0 || d.ms.length > 0) && (
        <div className="dp-fiche__bloc">
          <p className="dp-fiche__h">Autres fonctions dans les fichiers</p>
          {d.rx.map((r) => <p key={r} className="dp-fiche__fait">{r}. La fiche n° 7 ne donne pas d’indemnité spéciale pour cette fonction.</p>)}
          {autres.map((x) => <p key={`${x.s}-${x.l}-${x.f}`} className="dp-fiche__fait">{x.f}, {x.l}. Répertoire des élus du {dateFr(data.meta.rne)}{x.deb ? <>, fonction depuis le {dateFr(x.deb)}</> : null}. Ce n’est pas une fonction que l’article LO141-1 déclare incompatible.</p>)}
          {d.ms.map((m) => <p key={`${m.k}-${m.d}`} className="dp-fiche__fait">Le fichier de l’Assemblée le place « {m.o} »{m.q ? <> ({m.q})</> : null} depuis le {dateFr(m.d)}, sans date de fin.</p>)}
        </div>
      )}
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Ce que disent les données officielles</p>
        <p className="dp-fiche__fait">
          A pris part à <strong>{d.sol[1]}</strong> des <strong>{d.sol[0]}</strong> <Terme t="scrutin solennel">scrutins solennels</Terme>
          {pct(d.sol[1], d.sol[0]) != null && <> ({pct(d.sol[1], d.sol[0])}{NB}%)</>}
          {d.sol[1] > d.sol[2] && <>, dont {d.sol[1] - d.sol[2]} par <Terme t="délégation de vote">délégation</Terme></>}.
        </p>
        <p className="dp-fiche__fait">
          A pris part à <strong>{frNum(d.ord[1], 0)}</strong> des <strong>{frNum(d.ord[0], 0)}</strong> autres <Terme t="scrutin public">scrutins publics</Terme>
          {pct(d.ord[1], d.ord[0]) != null && <> ({pct(d.ord[1], d.ord[0])}{NB}%)</>}.
        </p>
        <p className="dp-fiche__fait">
          {cm ? <>Commission permanente ({d.com?.replace(/^Commission (des |de la |du |de l’)?/i, '').replace(/^./, (c) => c.toUpperCase())}) : présent à <strong>{cm[0]}</strong> réunions sur {nbCm}, excusé à {cm[1]}, absent à {cm[2]}.</> : <>Pas de commission permanente (fonction de président de l’Assemblée).</>}
        </p>
        {tardif && <p className="dp-fiche__petit">En fonction depuis le {dateFr(d.debut)} : seuls les votes et réunions depuis cette date sont comptés.</p>}
        <p className="dp-fiche__fait">{frNum(d.qs[0], 0)} question{d.qs[0] === 1 ? '' : 's'} écrite{d.qs[0] === 1 ? '' : 's'}, {frNum(d.qs[1], 0)} question{d.qs[1] === 1 ? '' : 's'} au gouvernement, {frNum(d.qs[2], 0)} question{d.qs[2] === 1 ? '' : 's'} orale{d.qs[2] === 1 ? '' : 's'} sans débat publiée{d.qs[0] + d.qs[1] + d.qs[2] === 1 ? '' : 's'} à son nom.</p>
        <p className="dp-fiche__petit">Ce nombre compte des questions publiées. Il ne mesure pas le temps de travail.</p>
      </div>
      {(lignesHatvp.length > 0 || !declarations.data || d.dx.length > 0 || d.hatvp) && (
        <div className="dp-fiche__bloc">
          <p className="dp-fiche__h">Déclarations publiées</p>
          {!declarations.data && <p className="dp-fiche__petit">{declarations.error ? 'Les lignes de la déclaration n’ont pas pu être chargées. La page HATVP les contient.' : 'Chargement des lignes de la déclaration…'}</p>}
          {lignesHatvp.slice(0, 8).map((h, i) => (
            <LigneDeclaration key={i} h={h} />
          ))}
          {lignesHatvp.length > 8 && <p className="dp-fiche__petit">{lignesHatvp.length - 8} autres lignes publiées dans la même déclaration.</p>}
          {d.dx.map((x) => <p key={`${x.d}-${x.c}`} className="dp-fiche__fait">Déport publié le {dateFr(x.d)}{x.c ? <> sur {x.c}</> : null}. {x.t}</p>)}
          {d.dx.length === 0 && <p className="dp-fiche__petit">Aucun déport de la législature en cours dans le fichier. L’absence de déport ne dit rien.</p>}
          <p className="dp-fiche__petit">Déclaration HATVP : activités, participations, conjoint, collaborateurs. Une évaluation de participation n’est pas un revenu. Le patrimoine n’est pas affiché. Les cases « données non publiées » non plus. Un mandat déclaré ici peut être terminé. Les montants sont donnés pour chaque année publiée, avec la mention brut ou net. « Année partielle possible » : la déclaration indique que l’activité a commencé après janvier ou fini avant décembre de cette année.</p>
          {d.hatvp && <p className="dp-fiche__petit"><a href={d.hatvp}>Page HATVP →</a></p>}
        </div>
      )}
    </div>
  );
}

function SiegesVacants() {
  if (VACANTS.length === 0) return <p className="dp-petit">Aucun siège vacant dans les fichiers de l’Assemblée au {dateFr(data.meta.genere)}.</p>;
  return (
    <div>
      <h3 id="dp-vacants-titre">Sièges sans titulaire au {dateFr(data.meta.genere)} ({VACANTS.length})</h3>
      <ul className="dp-liste-faits" aria-labelledby="dp-vacants-titre">
        {VACANTS.map((v) => (
          <li key={`${v.d}-${v.c}`}>
            {libLieuCirco(v.d, v.dn, v.c)} : {v.civ} {v.prenom} {v.nom}, dont le mandat a pris fin le {dateFr(v.fin)}{v.cause ? <> (« {v.cause} »)</> : null}. Le fichier de l’Assemblée n’indique pas de successeur à cette date.
          </li>
        ))}
      </ul>
      <p className="dp-petit">Source : Assemblée nationale, open data AMO30 (mandats de la XVIIe législature), cause de fin de mandat telle qu’elle y figure.</p>
    </div>
  );
}

function garde(d: Depute, situation: string | null): boolean {
  if (!situation) return true;
  if (situation === 'inc') return d.inc;
  if (situation === 'fonction') return d.roles.length > 0;
  if (situation === 'deport') return d.dx.length > 0;
  if (situation === 'mission') return d.ms.length > 0;
  return d.lo.length > 0;
}

function Hemicycle({ sel, onSel, filtre, situation }: { sel: string | null; onSel: (id: string) => void; filtre: string | null; situation: string | null }) {
  const [actif, setActif] = useState(0);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const aller = (i: number) => {
    const k = Math.max(0, Math.min(PLACES.length - 1, i));
    setActif(k);
    refs.current[k]?.focus();
  };
  const touche = (e: KeyboardEvent, i: number, d: Depute | null) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); aller(i + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); aller(i - 1); }
    else if (e.key === 'PageDown') { e.preventDefault(); aller(i + 20); }
    else if (e.key === 'PageUp') { e.preventDefault(); aller(i - 20); }
    else if (e.key === 'Home') { e.preventDefault(); aller(0); }
    else if (e.key === 'End') { e.preventDefault(); aller(PLACES.length - 1); }
    else if ((e.key === 'Enter' || e.key === ' ') && d) { e.preventDefault(); onSel(d.id); }
  };
  return (
    <svg className="dp-hemi" viewBox="0 0 640 340" role="group" aria-label="Hémicycle de l’Assemblée nationale : 577 sièges, un point par député, coloré selon son groupe politique" preserveAspectRatio="xMidYMid meet">
      {SIEGES.sieges.map((s, i) => {
        const d = PLACES[i];
        const dim = (!!filtre && (!d || d.g !== filtre)) || (!!situation && (!d || !garde(d, situation)));
        const choisi = !!d && d.id === sel;
        return (
          <g key={i} ref={(el) => { refs.current[i] = el; }} className="dp-siege" data-dim={dim || undefined} data-sel={choisi || undefined} data-vide={!d || undefined} data-alerte={d?.inc || undefined}
            tabIndex={i === actif ? 0 : -1} role="button" aria-pressed={d ? choisi : undefined} aria-disabled={d ? undefined : true}
            aria-label={d ? `${nomComplet(d)}, ${d.g}, siège ${d.s}${d.inc ? ', incompatibilité de mandat' : ''}` : 'Siège sans titulaire dans les données officielles'}
            onClick={() => { setActif(i); if (d) onSel(d.id); }} onKeyDown={(e) => touche(e, i, d)} onFocus={() => setActif(i)}>
            <circle cx={s.x} cy={s.y} r={choisi ? s.r * 1.45 : s.r} fill={d ? COULEUR[d.g] : 'none'} />
            <title>{d ? `${nomComplet(d)} (${d.g})${d.inc ? ' — incompatibilité' : ''}` : 'Siège sans titulaire'}</title>
          </g>
        );
      })}
      {SIEGES.sieges.map((s, i) => {
        const d = PLACES[i];
        if (!d?.inc) return null;
        const dim = (!!filtre && d.g !== filtre) || (!!situation && !garde(d, situation));
        const p = pastille(s);
        return (
          <g key={`alerte-${d.id}`} className="dp-alerte" data-dim={dim || undefined} aria-hidden="true" transform={`translate(${p.x} ${p.y})`}
            onClick={(e) => { e.stopPropagation(); setActif(i); onSel(d.id); }}>
            <circle r={PASTILLE_R} />
            <text textAnchor="middle" dominantBaseline="central" dy="0.15">!</text>
          </g>
        );
      })}
    </svg>
  );
}

function Chiffre({ v }: { v: number | null }) {
  return <>{v == null ? '—' : `${v}${NB}%`}</>;
}

export function Deputes() {
  const [sel, setSel] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<string | null>(null);
  const [situation, setSituation] = useState<string | null>(null);
  const [tri, setTri] = useState<'nom' | 'cv' | 'qe' | 'ag' | 'al'>('nom');
  const [nb, setNb] = useState(20);
  const [recherche, setRecherche] = useState('');
  const choisi = useMemo(() => DEPUTES.find((d) => d.id === sel) ?? null, [sel]);
  const declarations = useJson<Declarations>('deputes-declarations.json', sel !== null);
  const liste = useMemo(() => {
    const rows = DEPUTES.filter((d) => (!filtre || d.g === filtre) && garde(d, situation));
    const nom = (a: Depute, b: Depute) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr');
    if (tri === 'nom') return rows.sort(nom);
    const val = (d: Depute) => (tri === 'cv' ? d.cv : tri === 'qe' ? d.qs[0] : tri === 'ag' ? d.ag : d.al?.[0] ?? null);
    return rows.sort((a, b) => {
      const va = val(a); const vb = val(b);
      if (va == null && vb == null) return nom(a, b);
      if (va == null) return 1;
      if (vb == null) return -1;
      return vb - va || nom(a, b);
    });
  }, [filtre, situation, tri]);
  const alertes = useMemo(() => DEPUTES.filter((d) => d.inc).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')), []);
  const transitoires = useMemo(() => DEPUTES.filter((d) => d.lo.some((x) => x.tr) && !d.inc), []);
  const lignes = useMemo(() => GROUPES.map((g) => ({ g, a: agreger(DEPUTES.filter((d) => d.g === g.code)) })), []);
  const toutes = agreger(DEPUTES);
  const trouver = (v: string) => {
    const m = DEPUTES.find((d) => `${nomComplet(d)} (${d.g})` === v);
    if (m) { setSel(m.id); setRecherche(''); } else setRecherche(v);
  };
  const choisir = (id: string) => { setSel(id); };
  const sc = data.meta.scrutins;
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Assemblée nationale · législature en cours</p>
          <h1>Combien coûte un{NB}député{NB}?</h1>
        </div>
      </section>
      <div className="ui-container dp">
        <Essentiel phrases={[
          <>Un député touche {eur(R.brut_mensuel)} brut par mois, avant retenues.</>,
          <>L’Assemblée nationale compte {data.meta.sieges} sièges de députés.</>,
          <>La participation aux votes compte les votes enregistrés au nom du député, en personne ou par délégation : elle ne dit pas s’il était présent.</>,
        ]} />
        <TaPart missions={[MISSION_POUVOIRS]} note="Cette mission finance aussi la Présidence de la République, le Sénat et le Conseil constitutionnel, pas seulement l’Assemblée nationale." />
        <div className="dp-haut">
          <div className="dp-intro-bloc">
            <h2>Comment lire ce ticket{NB}?</h2>
            <p className="dp-intro">La question : combien l’État verse-t-il à un député, en salaire et en avantages, et que disent les données officielles de sa participation aux votes et aux commissions ?</p>
            <p className="dp-intro">Un député touche une <Terme t="indemnité parlementaire">indemnité</Terme> identique pour tous (sauf une majoration pour certaines fonctions). À côté, des enveloppes servent à travailler : une <Terme t="DFP">dotation de frais</Terme>, un <Terme t="crédit collaborateurs">crédit collaborateurs</Terme>, des transports. Ce n’est pas un salaire. Les montants du ticket sont ceux de 2026.</p>
            <p className="dp-intro">Plus bas, l’<Terme t="hémicycle">hémicycle</Terme> permet de voir chaque député : son groupe, et sa participation aux scrutins publics et aux réunions de commission, d’après les données ouvertes de l’Assemblée.</p>
            <p className="dp-intro">Les députés européens élus en France sont sur une page à part : <a href={href('/eurodeputes/')}>eurodéputés</a>.</p>
          </div>
          <div className="dp-ticket">
          <Metrics title="Ce que coûte un député" sub="Montants officiels 2026, par mois (brut sauf mention)" source="Source : Assemblée nationale, fiche de synthèse n° 7 (janvier 2026), budget 2026 de l’Assemblée."
            lien={() => `${window.location.origin}${href('/deputes/')}`}>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">1. Sa rémunération</p>
              <Ligne label="Indemnité de base" valeur={eur(R.indemnite_base)} />
              <Ligne label="Indemnité de résidence (3 %)" valeur={eur(R.indemnite_residence)} />
              <Ligne label="Indemnité de fonction (25 %)" valeur={eur(R.indemnite_fonction)} />
              <Ligne label="Brut par mois" valeur={eur(R.brut_mensuel)} sous={parAn(R.brut_mensuel)} fort />
              <Ligne label="Retraite, CSG-CRDS, chômage, formation" valeur={`−${eur(Object.values(R.retenues).reduce((a, b) => a + b, 0))}`} />
              <Ligne label="Net avant impôt" valeur={eur(R.net_mensuel)} sous={<>soit {eur(R.net_mensuel * 12)} par an ; imposable comme un salaire</>} fort />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">2. De quoi il dispose pour travailler</p>
              <Ligne label={<><Terme t="DFP">Dotation de frais</Terme>, par mois</>} valeur={eur(R.dfp_mensuelle.metropole)} sous={<>{parAn(R.dfp_mensuelle.metropole)}. Avance pour les frais du mandat (députés de métropole) : ni salaire, ni impôt, usage contrôlé. Le reste non dépensé revient à l’Assemblée en fin de législature.</>} />
              <Ligne label={<><Terme t="crédit collaborateurs">Crédit collaborateurs</Terme>, jusqu’à</>} valeur={eur(R.credit_collaborateurs_mensuel, 0)} sous={<>par mois, pour 5 collaborateurs au plus. C’est un plafond, payé aux collaborateurs et non au député. Les charges patronales sont payées en plus par l’Assemblée.</>} />
              <Ligne label="Transports" valeur="···" sous={<>train en 1re ou 2de classe ; 80 allers-retours en avion entre Paris et la circonscription (députés de métropole) et 12 autres destinations par an ; taxi sur la dotation de frais. Pas de montant individuel publié.</>} />
              <Ligne label="Logement à Paris" valeur={`≤${NB}${eur(R.hebergement_dotation_mensuelle_max, 0)}`} sous={<>par mois en dotation d’hébergement, ou une chambre à la résidence de l’Assemblée, ou une nuit d’hôtel remboursée jusqu’à 200{NB}€ (au choix).</>} />
              <Ligne label="Bureau, informatique, téléphone" valeur="···" sous="un bureau au Palais-Bourbon, 20 000 copies par an ; ordinateur et téléphone payés sur la dotation de frais." />
              <Ligne label="Garde d’enfant (moins de 3 ans)" valeur={eur(R.garde_enfant_mensuelle)} sous="par mois, par enfant concerné" />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">3. Après le mandat</p>
              <Ligne label="Retraite" valeur={`${frNum(R.pension_cotisation_taux, 2)}${NB}%`} sous="cotisation sur l’indemnité, complétée par une subvention du budget de l’Assemblée ; pension à partir de 62 ans et 3 mois (64 ans à terme)." />
              <Ligne label="Allocation chômage, jusqu’à" valeur={eur(4353.31)} sous={<>par mois : 57{NB}% de l’indemnité, de 6 à 36 mois selon l’âge et le taux de chômage. Financée par une cotisation des députés de {eur(R.retenues.famdre)} par mois.</>} />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">4. Ce qui change d’un député à l’autre</p>
              <Ligne label="Indemnité de fonction en plus" valeur="···" sous={<>Président de l’Assemblée {eur(R.indemnites_speciales['Président'])}, questeur {eur(R.indemnites_speciales['Questeur'])}, vice-président {eur(R.indemnites_speciales['Vice-Président'])}, président de commission {eur(R.indemnites_speciales['Président de commission'])}, secrétaire du Bureau {eur(R.indemnites_speciales['Secrétaire'])} (brut par mois).</>} />
              <Ligne label="Dotation de frais selon le territoire" valeur="···" sous={<>{eur(R.dfp_mensuelle.metropole)} en métropole, {eur(R.dfp_mensuelle.outre_mer)} outre-mer, {eur(R.dfp_mensuelle.pacifique)} dans le Pacifique, {eur(R.dfp_mensuelle.hfe_europe)} ou {eur(R.dfp_mensuelle.hfe_hors_europe)} pour les Français de l’étranger.</>} />
              <Ligne label="Plafond des indemnités locales, fiche n° 7" valeur={eur(R.ecretement_mandats_locaux_mensuel)} sous="Plafond des indemnités locales ajoutées à l’indemnité de base : la moitié de cette base. Ce n’est pas le total perçu." />
              <Ligne label="Plafond DGCL au 1er janvier 2025" valeur={eur(R.plafond_cumul_net_2025)} sous="Total des rémunérations après cotisations sociales, pour un élu qui cumule. La page n’est pas mise à jour pour 2026. Les fichiers ne disent pas ce que chaque député touche vraiment." />
              <Ligne label="Dépenses réelles" valeur="···" sous="Aucun relevé individuel dans les données ouvertes de l’Assemblée : les montants ci-dessus sont des droits, pas des dépenses constatées." />
            </div>
            <div className="tk-groupe tk-groupe--employeur">
              <p className="tk-groupe__titre">Pour les 577 députés, budget 2026 de l’Assemblée</p>
              <Ligne label="Indemnités parlementaires" valeur={meur(B.indemnites)} />
              <Ligne label="Charges sociales (dont pensions)" valeur={meur(B.charges_sociales)} />
              <Ligne label="Crédit collaborateurs, charges comprises" valeur={meur(B.credit_collaborateurs)} />
              <Ligne label="Dotation de frais" valeur={meur(B.dfp)} />
              <Ligne label="Déplacements" valeur={meur(B.deplacements)} />
            </div>
            <div className="ui-metric ui-metric--primary tk-total">
              <div className="ui-metric__label">Total des lignes liées aux députés</div>
              <div className="ui-metric__big"><span className="ui-metric__value tnum">{frNum(TOTAL_BUDGET, 1)}</span><span className="ui-metric__unit">M€</span></div>
              <div className="ui-metric__hint">soit {frNum(MOYENNE / 1000, 0)}{NB}000{NB}€ par siège et par an en moyenne, <strong>dont {frNum(((B.credit_collaborateurs * 1e6) / data.meta.sieges) / 1000, 0)}{NB}000{NB}€ pour les collaborateurs</strong>. Budgété, pas dépensé.</div>
            </div>
          </Metrics>
          </div>
        </div>

        <section className="dp-section" aria-labelledby="dp-hemi-titre">
          <h2 id="dp-hemi-titre">Qui siège dans l’hémicycle ?</h2>
          <p className="dp-intro">
            Chaque point est un des 577 sièges, coloré selon le <Terme t="groupe politique">groupe</Terme> du député. Une pastille sur le coin du point signale une incompatibilité de mandat : le répertoire des élus du {dateFr(data.meta.rne)} attribue encore une fonction que l’article LO141-1 du code électoral déclare incompatible. Les groupes sont rangés de la gauche à la droite dans l’ordre usuel : c’est une lecture simplifiée, pas le plan officiel des places. {data.meta.nb_deputes} sièges ont un titulaire dans le fichier officiel du {dateFr(data.meta.genere)} ; {data.meta.sieges - data.meta.nb_deputes === 1 ? 'le siège restant apparaît' : `les ${data.meta.sieges - data.meta.nb_deputes} autres apparaissent`} en creux.
          </p>
          <div className="dp-legende" role="group" aria-label="Filtrer par groupe politique">
            {GROUPES.map((g) => (
              <button key={g.code} type="button" className="dp-chip" aria-pressed={filtre === g.code} onClick={() => { setFiltre(filtre === g.code ? null : g.code); setNb(20); }}>
                <span className="dp-puce" style={{ background: g.couleur }} aria-hidden="true" />
                <span className="dp-chip__code">{g.code}</span><span className="dp-chip__n tnum">{g.n}</span>
              </button>
            ))}
          </div>
          <p className="dp-legende__etat" aria-live="polite">{filtre ? <>{NOMGROUPE[filtre]} : {liste.length} députés. <button type="button" className="dp-lien" onClick={() => setFiltre(null)}>Tout afficher</button></> : 'Clique sur un groupe pour le mettre en évidence.'}</p>
          <div className="dp-legende" role="group" aria-label="Filtrer par situation">
            {([
              ['inc', 'Incompatibilité'],
              ['fonction', 'Indemnité de fonction'],
              ['deport', 'Déport'],
              ['mission', 'Mission ou gouvernement'],
              ['mandat', 'Autre mandat'],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" className="dp-sit" aria-pressed={situation === id} onClick={() => { setSituation(situation === id ? null : id); setNb(20); }}>{label}</button>
            ))}
          </div>
          <div className="dp-scene">
            <Hemicycle sel={sel} onSel={choisir} filtre={filtre} situation={situation} />
            <label className="dp-recherche">
              <span>Chercher un député</span>
              <input type="search" list="dp-noms" value={recherche} onChange={(e) => trouver(e.target.value)} placeholder="Nom ou prénom" autoComplete="off" />
              <datalist id="dp-noms">{DEPUTES.map((d) => <option key={d.id} value={`${nomComplet(d)} (${d.g})`} />)}</datalist>
            </label>
          </div>
          <Fiche key={choisi?.id ?? 'vide'} d={choisi} declarations={declarations} />
          <SiegesVacants />
          <div>
            <h2 id="dp-sit-titre">Quelles sont les situations particulières{NB}?</h2>
            <p className="dp-intro">Les personnes ci-dessous ont encore, dans le répertoire national des élus du {dateFr(data.meta.rne)}, une fonction que l’article LO141-1 déclare incompatible avec le mandat de député. La pastille sur l’hémicycle désigne le même fait.</p>
            <ul className="dp-liste-faits">
              {alertes.map((d) => (
                <li key={d.id}>
                  <button type="button" className="dp-lien" onClick={() => choisir(d.id)}>{d.civ} {nomComplet(d)}</button>
                  {' '}— {d.lo.filter((x) => x.inc).map((x) => `${x.f}, ${x.l}`).join(' ; ')}. Incompatibilité au sens de l’article LO141-1. Tant qu’elle n’est pas levée, l’article dit qu’il ne perçoit que l’indemnité parlementaire.
                </li>
              ))}
            </ul>
            {transitoires.length > 0 && (
              <>
                <p className="dp-intro">Le même article dit que ses dispositions sur les conseils départementaux s’appliquent à compter du prochain renouvellement général. Ces fonctions sont donc écrites ici, sans la pastille.</p>
                <ul className="dp-liste-faits">
                  {transitoires.map((d) => (
                    <li key={d.id}>
                      <button type="button" className="dp-lien" onClick={() => choisir(d.id)}>{d.civ} {nomComplet(d)}</button>
                      {' '}— {d.lo.filter((x) => x.tr).map((x) => `${x.f}, ${x.l}`).join(' ; ')}.
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        <VotesBudget />

        <section className="dp-section" aria-labelledby="dp-pres-titre">
          <h2 id="dp-pres-titre">Que disent les données de la présence{NB}?</h2>
          <p className="dp-intro">
            Il n’existe pas de « taux de présence » officiel en séance : les députés n’ont pas à signer à chaque instant, et beaucoup de votes ont lieu pendant des réunions de commission. Deux mesures publiques existent : les <Terme t="scrutin public">scrutins publics</Terme> (chaque vote est enregistré au nom du député) et la présence en commission. Le tableau les additionne par groupe, sans classer personne.
          </p>
          <TableWrap label="Participation par groupe politique">
            <table className="ui-table dp-table">
              <caption>Du {dateFr(sc.premier)} au {dateFr(sc.dernier)}</caption>
              <thead><tr><th scope="col">Groupe</th><th scope="col" className="num">Sièges</th><th scope="col" className="num"><Terme t="scrutin solennel">Solennels</Terme></th><th scope="col" className="num">Autres</th><th scope="col" className="num">Présence</th></tr></thead>
              <tbody>
                {lignes.map(({ g, a }) => (
                  <tr key={g.code}>
                    <th scope="row"><span className="dp-puce" style={{ background: g.couleur }} aria-hidden="true" /> <span className="dp-nomlong">{g.nom} </span><span className="dp-muted">{g.code}</span></th>
                    <td className="num tnum">{a.n}</td><td className="num tnum"><Chiffre v={a.sol} /></td><td className="num tnum"><Chiffre v={a.ord} /></td><td className="num tnum"><Chiffre v={a.com} /></td>
                  </tr>
                ))}
                <tr className="dp-table__total"><th scope="row">Ensemble des députés</th><td className="num tnum">{toutes.n}</td><td className="num tnum"><Chiffre v={toutes.sol} /></td><td className="num tnum"><Chiffre v={toutes.ord} /></td><td className="num tnum"><Chiffre v={toutes.com} /></td></tr>
              </tbody>
            </table>
          </TableWrap>
          <p className="dp-petit">Part des scrutins (ou des réunions de commission) auxquels les membres du groupe ont pris part, en additionnant les décomptes. Les {frNum(sc.solennels, 0)} scrutins solennels et les {frNum(sc.ordinaires, 0)} autres scrutins publics sont comptés séparément.</p>
          <Callout tone="warn">
            <strong>Ce que ces chiffres ne disent pas.</strong> Un député absent peut avoir confié son vote à un collègue (<Terme t="délégation de vote">délégation</Terme>) : son vote est compté à son nom. Un député qui ne vote pas peut travailler en commission, en circonscription, ou sur un texte qui n’est pas voté ce jour-là. Les votes à main levée ne laissent aucune trace. Ces pourcentages ne mesurent donc ni le « travail réel » ni la valeur d’un élu. Le montant « par scrutin » de la fiche divise l’indemnité par les votes enregistrés au nom du député, y compris par procuration. Ce n’est pas un classement.
          </Callout>
          <p className="dp-petit">Règle de l’Assemblée (Règlement, art. 159) : un député qui prend part à moins des deux tiers des scrutins solennels d’une session voit son indemnité de fonction réduite d’un tiers, et de deux tiers s’il prend part à moins de la moitié, compte tenu des délégations et des excuses. En commission (art. 42), chaque absence au-delà de deux par mois, le mercredi matin, coûte 25{NB}% de l’indemnité de fonction.</p>
        </section>

        <section className="dp-section" aria-labelledby="dp-liste-titre">
          <h2 id="dp-liste-titre">Tous les députés{filtre ? `, groupe ${filtre}` : ''}</h2>
          <p className="dp-intro">L’ordre de départ est alphabétique. Changer l’ordre ne crée pas un classement : c’est un outil pour retrouver une ligne.</p>
          <label className="dp-recherche">
            <span>Ordre de la liste</span>
            <select value={tri} onChange={(e) => { setTri(e.target.value as typeof tri); setNb(20); }}>
              <option value="nom">Alphabétique</option>
              <option value="cv">Montant par scrutin enregistré</option>
              <option value="qe">Questions écrites publiées</option>
              <option value="ag">Âge</option>
              <option value="al">Législatures depuis 1997</option>
            </select>
          </label>
          <TableWrap label="Liste des députés">
            <table className="ui-table dp-table">
              <caption>{liste.length} députés. L’ordre de départ est alphabétique.</caption>
              <thead><tr><th scope="col">Député</th><th scope="col">Groupe</th><th scope="col">Circonscription</th><th scope="col" className="num">Siège</th><th scope="col" className="num">Scrutins solennels</th></tr></thead>
              <tbody>
                {liste.slice(0, nb).map((d) => (
                  <tr key={d.id}>
                    <th scope="row">{d.nom} {d.prenom}</th>
                    <td><span className="dp-puce" style={{ background: COULEUR[d.g] }} aria-hidden="true" /> {d.g}</td>
                    <td>{d.d}, {d.c}{d.c === 1 ? 're' : 'e'}</td>
                    <td className="num tnum">{d.s}</td>
                    <td className="num tnum">{d.sol[1]}{NB}/{NB}{d.sol[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          {nb < liste.length && <p className="dp-plus"><button type="button" className="ui-btn ui-btn--secondary" onClick={() => setNb(nb + 40)}>Voir 40 de plus ({liste.length - nb} restants)</button></p>}
        </section>

        <section className="dp-section dp-sources" aria-labelledby="dp-src-titre">
          <h2 id="dp-src-titre">D’où viennent ces chiffres{NB}?</h2>
          <ul>
            {data.meta.sources.map((s) => <li key={s.url}><a href={s.url}>{s.nom}</a> · {s.licence}</li>)}
          </ul>
          <p className="dp-petit">Données du {dateFr(data.meta.genere)}. « A pris part » signifie : vote enregistré à son nom (pour, contre ou abstention), en personne ou par délégation. Le dénominateur compte les scrutins organisés depuis la prise de fonction du député, hors ceux où il siège comme membre du gouvernement, président de l’Assemblée ou président de séance. Chiffres recalculés par <code>data/deputes/build_deputes.py</code> et recoupés avec les scores de participation de Datan (écart médian : moins d’un point). <a href={href('/methode/')}>Méthode du site</a></p>
        </section>
      </div>
    </>
  );
}
