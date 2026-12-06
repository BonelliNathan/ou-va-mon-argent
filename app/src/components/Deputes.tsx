// Page « Ce que coûte un député » : ticket de rémunération et d'avantages, hémicycle (577 sièges), fiche par député, groupes.
// Données : src/data/deputes.json (data/deputes/build_deputes.py : Assemblée nationale, open data et fiche de synthèse n° 7).
// Aucune note, aucun classement : ordre alphabétique, formulations factuelles (« a pris part à X scrutins sur Y »).
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { href } from '../App';
import { frNum } from '../lib/format';
import { Callout, Metrics, TableWrap, Terme } from '../ui';
import { Ligne } from './Recap';
import { agreger, dateFr, libCirco, nomComplet, pct, placer, siegesHemicycle, type Depute, type Groupe } from '../lib/deputes';
import data from '../data/deputes.json';

const NB = '\u00a0';
const R = data.remuneration;
const B = R.budget_2026_meur;
const DEPUTES = data.deputes as unknown as Depute[];
const GROUPES = data.groupes as Groupe[];
const SIEGES = siegesHemicycle();
const PLACES = placer(DEPUTES, GROUPES);
const COULEUR = Object.fromEntries(GROUPES.map((g) => [g.code, g.couleur]));
const NOMGROUPE = Object.fromEntries(GROUPES.map((g) => [g.code, g.nom]));
const ZONE: Record<Depute['z'], string> = {
  metropole: 'élu en métropole', outre_mer: 'élu outre-mer (DOM, Saint-Martin, Saint-Barthélemy, Saint-Pierre-et-Miquelon)',
  pacifique: 'élu dans le Pacifique (Polynésie, Nouvelle-Calédonie, Wallis-et-Futuna)', hfe_europe: 'élu des Français de l’étranger (Europe)',
  hfe_hors_europe: 'élu des Français de l’étranger (hors Europe)',
};
const eur = (n: number, d = 2) => `${frNum(n, d)}${NB}€`;
const meur = (n: number) => `${frNum(n, 2)}${NB}M€`;
const parAn = (n: number) => <>soit {eur(n * 12)} par an</>;
const TOTAL_BUDGET = B.indemnites + B.charges_sociales + B.credit_collaborateurs + B.dfp + B.deplacements;
const MOYENNE = (TOTAL_BUDGET * 1e6) / data.meta.sieges;

function Fiche({ d }: { d: Depute | null }) {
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
  return (
    <div className="dp-fiche" aria-live="polite">
      <p className="dp-fiche__titre">
        <span className="dp-puce" style={{ background: COULEUR[d.g] }} aria-hidden="true" />
        {d.civ} {nomComplet(d)}
      </p>
      <p className="dp-fiche__sous">{NOMGROUPE[d.g]} ({d.g}) · {libCirco(d)} · siège n°{NB}{d.s}</p>
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Ce que l’Assemblée lui verse</p>
        <Ligne label="Indemnité brute par mois" valeur={eur(brut)} sous={d.spe ? <>dont {eur(d.spe)} de fonction ({d.roles.join(', ').toLowerCase()})</> : <>identique pour tous les députés</>} />
        <Ligne label={<><Terme t="DFP">Dotation de frais</Terme>, par mois</>} valeur={eur(dfp)} sous={ZONE[d.z]} />
        <Ligne label={<><Terme t="crédit collaborateurs">Crédit collaborateurs</Terme></>} valeur={`≤${NB}${eur(R.credit_collaborateurs_mensuel, 0)}`} sous="plafond mensuel, payé aux collaborateurs" />
      </div>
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
        {d.hatvp && <p className="dp-fiche__petit"><a href={d.hatvp}>Déclarations d’intérêts (HATVP) →</a></p>}
      </div>
    </div>
  );
}

function Hemicycle({ sel, onSel, filtre }: { sel: string | null; onSel: (id: string) => void; filtre: string | null }) {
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
        const dim = !!filtre && (!d || d.g !== filtre);
        const choisi = !!d && d.id === sel;
        return (
          <g key={i} ref={(el) => { refs.current[i] = el; }} className="dp-siege" data-dim={dim || undefined} data-sel={choisi || undefined} data-vide={!d || undefined}
            tabIndex={i === actif ? 0 : -1} role="button" aria-pressed={d ? choisi : undefined} aria-disabled={d ? undefined : true}
            aria-label={d ? `${nomComplet(d)}, ${d.g}, siège ${d.s}` : 'Siège sans titulaire dans les données officielles'}
            onClick={() => { setActif(i); if (d) onSel(d.id); }} onKeyDown={(e) => touche(e, i, d)} onFocus={() => setActif(i)}>
            <circle cx={s.x} cy={s.y} r={choisi ? s.r * 1.45 : s.r} fill={d ? COULEUR[d.g] : 'none'} />
            <title>{d ? `${nomComplet(d)} (${d.g})` : 'Siège sans titulaire'}</title>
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
  const [nb, setNb] = useState(20);
  const [recherche, setRecherche] = useState('');
  const choisi = useMemo(() => DEPUTES.find((d) => d.id === sel) ?? null, [sel]);
  const liste = useMemo(() => DEPUTES.filter((d) => !filtre || d.g === filtre), [filtre]);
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
          <h1>Ce que coûte un{NB}député</h1>
        </div>
      </section>
      <div className="ui-container dp">
        <div className="dp-haut">
          <div className="dp-intro-bloc">
            <h2>Comment lire ce ticket</h2>
            <p className="dp-intro">La question : combien l’État verse-t-il à un député, en salaire et en avantages, et que disent les données officielles de sa participation aux votes et aux commissions ?</p>
            <p className="dp-intro">Un député touche une <Terme t="indemnité parlementaire">indemnité</Terme> identique pour tous (sauf une majoration pour certaines fonctions). À côté, des enveloppes servent à travailler : une <Terme t="DFP">dotation de frais</Terme>, un <Terme t="crédit collaborateurs">crédit collaborateurs</Terme>, des transports. Ce n’est pas un salaire. Les montants du ticket sont ceux de 2026.</p>
            <p className="dp-intro">Plus bas, l’<Terme t="hémicycle">hémicycle</Terme> permet de voir chaque député : son groupe, et sa participation aux scrutins publics et aux réunions de commission, d’après les données ouvertes de l’Assemblée.</p>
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
              <Ligne label="Autres mandats" valeur="···" sous={<>Les indemnités d’un mandat local s’ajoutent dans la limite de {eur(R.ecretement_mandats_locaux_mensuel)} par mois.</>} />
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
            Chaque point est un des 577 sièges, coloré selon le <Terme t="groupe politique">groupe</Terme> du député. Les groupes sont rangés de la gauche à la droite dans l’ordre usuel : c’est une lecture simplifiée, pas le plan officiel des places. {data.meta.nb_deputes} sièges ont un titulaire dans le fichier officiel du {dateFr(data.meta.genere)} ; les {data.meta.sieges - data.meta.nb_deputes} autres apparaissent en creux.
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
          <div className="dp-scene">
            <Hemicycle sel={sel} onSel={choisir} filtre={filtre} />
            <label className="dp-recherche">
              <span>Chercher un député</span>
              <input type="search" list="dp-noms" value={recherche} onChange={(e) => trouver(e.target.value)} placeholder="Nom ou prénom" autoComplete="off" />
              <datalist id="dp-noms">{DEPUTES.map((d) => <option key={d.id} value={`${nomComplet(d)} (${d.g})`} />)}</datalist>
            </label>
          </div>
          <Fiche d={choisi} />
        </section>

        <section className="dp-section" aria-labelledby="dp-pres-titre">
          <h2 id="dp-pres-titre">Ce que les données disent de la présence</h2>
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
            <strong>Ce que ces chiffres ne disent pas.</strong> Un député absent peut avoir confié son vote à un collègue (<Terme t="délégation de vote">délégation</Terme>) : son vote est compté à son nom. Un député qui ne vote pas peut travailler en commission, en circonscription, ou sur un texte qui n’est pas voté ce jour-là. Les votes à main levée ne laissent aucune trace. Ces pourcentages ne mesurent donc ni le « travail réel » ni la valeur d’un élu, et la page ne les rapproche pas de la rémunération.
          </Callout>
          <p className="dp-petit">Règle de l’Assemblée (Règlement, art. 159) : un député qui prend part à moins des deux tiers des scrutins solennels d’une session voit son indemnité de fonction réduite d’un tiers, et de deux tiers s’il prend part à moins de la moitié, compte tenu des délégations et des excuses. En commission (art. 42), chaque absence au-delà de deux par mois, le mercredi matin, coûte 25{NB}% de l’indemnité de fonction.</p>
        </section>

        <section className="dp-section" aria-labelledby="dp-liste-titre">
          <h2 id="dp-liste-titre">Tous les députés{filtre ? `, groupe ${filtre}` : ''}</h2>
          <p className="dp-intro">Par ordre alphabétique. Pour ouvrir la fiche d’un député, cherche son nom ou clique son siège dans l’hémicycle.</p>
          <TableWrap label="Liste des députés">
            <table className="ui-table dp-table">
              <caption>{liste.length} députés, ordre alphabétique</caption>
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
          <h2 id="dp-src-titre">Sources et méthode</h2>
          <ul>
            {data.meta.sources.map((s) => <li key={s.url}><a href={s.url}>{s.nom}</a> · {s.licence}</li>)}
          </ul>
          <p className="dp-petit">Données du {dateFr(data.meta.genere)}. « A pris part » signifie : vote enregistré à son nom (pour, contre ou abstention), en personne ou par délégation. Le dénominateur compte les scrutins organisés depuis la prise de fonction du député, hors ceux où il siège comme membre du gouvernement, président de l’Assemblée ou président de séance. Chiffres recalculés par <code>data/deputes/build_deputes.py</code> et recoupés avec les scores de participation de Datan (écart médian : moins d’un point). <a href={href('/methode/')}>Méthode du site</a></p>
        </section>
      </div>
    </>
  );
}
