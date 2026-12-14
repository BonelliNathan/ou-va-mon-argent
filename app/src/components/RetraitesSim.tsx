// Simulateur pédagogique de la page Retraites : ce que coûtent tes cotisations retraite, et ce qu'une part placée en
// capitalisation aurait pu donner selon trois rendements historiques. Paramètres : src/data/retraites.json. Calculs : lib/retraites.ts.
import { useEffect, useId, useRef, useState } from 'react';
import { trackUneFois } from '../lib/analytics';
import { frNum } from '../lib/format';
import { brutPourNetAnnuel } from '../lib/impot';
import { capitalAccumule, cotisationsRetraite, dureeDeReference, rendements, renteAnnuelle, SCENARIOS, type Scenario } from '../lib/retraites';
import { ChartFrame, Terme } from '../ui';
import { Courbe, TraitLegende } from './RetraitesCourbes';
import data from '../data/retraites.json';

const NB = '\u00a0';
const eur = (v: number) => frNum(Math.round(v), 0) + NB + '€';
const NOM: Record<Scenario, string> = { prudent: 'Prudent', median: 'Médian', optimiste: 'Optimiste' };
const CLASSE: Record<Scenario, string> = { prudent: 'ret-serie-3', median: 'ret-serie-1', optimiste: 'ret-serie-2' };
const LEG: Record<Scenario, 's1' | 's2' | 's3'> = { prudent: 's3', median: 's1', optimiste: 's2' };
const france = data.systemes_mixtes.pays.find((p) => p.code === 'FR')!;
const cot = data.cotisations_simulateur;
const fenetres = data.bourse.scenarios_par_duree_ans;
const borne = (v: number, min: number, max: number) => Math.min(Math.max(Number.isFinite(v) ? v : min, min), max);

/** Champ numérique avec son libellé lié. */
function ChampNombre({ label, valeur, onChange, min, max, pas = 1, aide }: { label: string; valeur: number; onChange: (v: number) => void; min: number; max: number; pas?: number; aide?: React.ReactNode }) {
  const id = useId();
  return (
    <div className="ret-sim__champ">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" inputMode="numeric" min={min} max={max} step={pas} value={valeur} onChange={(e) => onChange(Number(e.target.value))} aria-describedby={aide ? id + '-aide' : undefined} />
      {aide && <p id={id + '-aide'} className="ret-sim__aide">{aide}</p>}
    </div>
  );
}

export function RetraitesSim() {
  const [type, setType] = useState<'brut' | 'net'>('brut');
  const [mensuel, setMensuel] = useState(2500);
  const [age, setAge] = useState(30);
  const [depart, setDepart] = useState(Math.round(france.age_normal_2024));
  const [part, setPart] = useState(50);
  const [dureeRente, setDureeRente] = useState(25);
  // Premier changement d'un champ = simulateur utilisé (une fois par session) ; l'affichage initial ne compte pas.
  const aDejaAffiche = useRef(false);
  useEffect(() => {
    if (aDejaAffiche.current) trackUneFois('retraites-sim', 'retirement_sim_used');
    aDejaAffiche.current = true;
  }, [type, mensuel, age, depart, part, dureeRente]);
  const idPart = useId(), idType = useId();

  const salaire = borne(mensuel, 0, 100000) * 12;
  const brutAnnuel = type === 'brut' ? salaire : brutPourNetAnnuel(salaire);
  const c = cotisationsRetraite(brutAnnuel);
  const ageOk = borne(age, 16, 75);
  const annees = Math.max(borne(depart, 16, 80) - ageOk, 0);
  const ref = dureeDeReference(annees);
  const r = rendements(annees);
  const versement = c.total * part / 100;
  const nRente = borne(dureeRente, 1, 50);
  const res = SCENARIOS.map((s) => {
    const capital = capitalAccumule(versement, r[s], annees);
    return { s, capital, rente: renteAnnuelle(capital, r[s], nRente) };
  });
  const repere = brutAnnuel * france.taux_remplacement_brut_public_pct / 100 * (1 - part / 100);
  const pas = Math.max(1, Math.round(annees / 40));
  const ans = Array.from({ length: Math.floor(annees / pas) + 1 }, (_, i) => i * pas);
  if (ans.at(-1) !== annees) ans.push(annees);
  const series = SCENARIOS.map((s) => ({ classe: CLASSE[s], points: ans.map((k) => ({ x: ageOk + k, y: capitalAccumule(versement, r[s], k) })) }));

  return (
    <div className="ret-sim">
      <div className="ret-sim__champs">
        <div className="ret-sim__champ">
          <fieldset>
            <legend id={idType}>Ton salaire est exprimé en</legend>
            <label><input type="radio" name={idType} checked={type === 'brut'} onChange={() => setType('brut')} /> brut</label>{' '}
            <label><input type="radio" name={idType} checked={type === 'net'} onChange={() => setType('net')} /> net</label>
          </fieldset>
        </div>
        <ChampNombre label={'Salaire mensuel ' + type + ' (€)'} valeur={mensuel} onChange={setMensuel} min={0} max={100000} pas={50}
          aide={type === 'net' ? <>Soit environ {eur(brutAnnuel / 12)} brut par mois.</> : undefined} />
        <ChampNombre label="Ton âge" valeur={age} onChange={setAge} min={16} max={75} />
        <ChampNombre label="Âge de départ souhaité" valeur={depart} onChange={setDepart} min={16} max={80}
          aide={<>Durée d’épargne : {annees} an{annees > 1 ? 's' : ''}.</>} />
        <div className="ret-sim__champ">
          <label htmlFor={idPart}>Part capitalisée : <strong className="tnum">{part}{NB}%</strong></label>
          <input id={idPart} type="range" min={0} max={100} step={5} value={part} onChange={(e) => setPart(Number(e.target.value))} aria-describedby={idPart + '-aide'} />
          <p id={idPart + '-aide'} className="ret-sim__aide">Part de tes cotisations retraite qui serait placée en <Terme t="capitalisation">capitalisation</Terme> au lieu de la <Terme t="répartition">répartition</Terme>.</p>
        </div>
        <ChampNombre label="Durée de versement de la rente (années)" valeur={dureeRente} onChange={setDureeRente} min={1} max={50}
          aide="Ton hypothèse : pendant combien d’années le capital est reversé." />
      </div>

      <div className="ret-sim__resultats" aria-live="polite">
        <section className="ret-sim__res">
          <h3>Tes cotisations retraite par an</h3>
          <p className="ret-sim__gros">{eur(c.total)}</p>
          <p>dont {eur(c.salarie)} sur ta fiche de paie et {eur(c.employeur)} payés par l’employeur.</p>
          <p className="ret-sim__aide">Taux Urssaf {cot.annee} : tranche 1 jusqu’au <Terme t="plafond de la Sécurité sociale">plafond de la Sécurité sociale</Terme> ({eur(cot.pass_annuel_euros)} par an), tranche 2 au-delà.</p>
        </section>
        <section className="ret-sim__res">
          <h3>Repère en répartition</h3>
          <p className="ret-sim__gros">{eur(repere / 12)} brut par mois</p>
          <p>D’après l’OCDE, la pension publique brute d’un salarié français au salaire moyen, carrière complète, vaut {frNum(france.taux_remplacement_brut_public_pct, 1)}{NB}% de son salaire moyen de carrière{part > 0 ? <>, appliqué ici à la part restée en répartition</> : null}. C’est un ordre de grandeur, pas ta pension.</p>
          <p><a href="https://www.info-retraite.fr/">Estimer ta vraie pension sur info-retraite.fr</a></p>
        </section>
        <section className="ret-sim__res">
          <h3>En capitalisation, après {annees} an{annees > 1 ? 's' : ''}</h3>
          {part === 0 || annees === 0 ? <p>Rien n’est placé : choisis une part capitalisée et un âge de départ plus tardif que ton âge.</p> : (
            <ul className="ret-sim__scen">
              {res.map(({ s, capital, rente }) => (
                <li key={s}><span><strong>{NOM[s]}</strong> ({frNum(r[s] * 100, 1)}{NB}% par an)</span><span className="tnum">{eur(capital)} · {eur(rente / 12)} par mois</span></li>
              ))}
            </ul>
          )}
          <p className="ret-sim__aide">Versement de {eur(versement)} par an. Rendements <Terme t="rendement réel">réels</Terme> des actions américaines sur toutes les périodes de {ref} ans depuis {fenetres[ref].premiere_fenetre.slice(0, 4)} : prudent = 1 période sur 10 a fait moins bien, médian = la moitié, optimiste = 1 sur 10 a fait mieux. Montants en euros d’aujourd’hui.</p>
        </section>
      </div>

      {part > 0 && annees > 0 && (
        <ChartFrame label={'Capital accumulé selon l’âge, trois scénarios, de ' + ageOk + ' à ' + (ageOk + annees) + ' ans'}
          legend={<>{SCENARIOS.map((s) => <TraitLegende key={s} serie={LEG[s]}>{NOM[s].toLowerCase()}</TraitLegende>)}<span>capital selon ton âge, en euros d’aujourd’hui</span></>}
          table={{ caption: 'Capital accumulé par âge', head: ['Âge', ...SCENARIOS.map((s) => NOM[s])], libellesCourts: true,
            rows: ans.filter((k, i) => i % 5 === 0 || k === annees).map((k) => [ageOk + k, ...SCENARIOS.map((s) => eur(capitalAccumule(versement, r[s], k)))]) }}>
          <Courbe series={series} yMin={0} fmtY={(v) => frNum(v / 1000, 0) + NB + 'k€'} pasX={annees > 24 ? 10 : 5} />
        </ChartFrame>
      )}
      <p className="ui-hero__src">Calcul pédagogique : salaire constant en euros d’aujourd’hui, versement en fin d’année, rendements avant frais, impôts et change. Le capital reste placé au même rendement pendant les {dureeRente} an{dureeRente > 1 ? 's' : ''} de versement puis est épuisé au bout de {dureeRente} an{dureeRente > 1 ? 's' : ''}, à la différence de la pension publique versée à vie. Méthode des scénarios : {data.bourse.methode_scenarios}</p>
    </div>
  );
}
