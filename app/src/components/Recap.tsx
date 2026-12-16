// Page « Le ticket de la France » : tout le site sur un seul ticket de caisse, du plus large au plus précis.
// Chiffres : src/data/recap.json (data/recap/build_recap.py : loi de finances 2026 art. 147, Insee), europe.json, simulateur.json,
// public/aide-app.json n'est pas chargé ici : le total d'aide vient de recap.json (copié de aide-app.json au build).
import type { ReactNode } from 'react';
import type { SourceId } from '../lib/sources';
import { href } from '../App';
import { court, HORS_CHAMP, MISSION_DETTE, repartir, usdVersEurParHabitant, type Simulateur } from '../lib/budget';
import { frNum } from '../lib/format';
import { versParams } from '../lib/questionnaire';
import type { MonArgent } from '../hooks/useMonArgent';
import { Annote, Bulle, Metrics, Terme } from '../ui';
import { CalculPerimetre } from '../ui/CalculPerimetre';
import { CeQueNeDisentPas } from '../ui/CeQueNeDisentPas';
import { Essentiel } from '../ui/Essentiel';
import { BLOCS_TICKET, nombreEnLettres } from '../lib/ticketBlocs';
import { infoMission } from '../lib/explications';
import { PartagerTicket, TaPart } from './TaPart';
import { EcartBudget } from './EcartBudget';
import { DetteDetenteurs } from './DetteDetenteurs';
import { PrelevementsObligatoires } from './PrelevementsObligatoires';
import { DetteInterets } from './DetteInterets';
import niches from '../data/niches.json';
import recap from '../data/recap.json';
import europe from '../data/europe.json';

const NB = '\u00a0';
const E = recap.etat_2026;
const md = (meur: number, d = 1) => `${frNum(meur / 1000, d)}${NB}Md€`;
const signe = (n: number) => (n < 0 ? '−' : '+');

/** src : sources de la ligne (sinon celles du ticket) ; estime : chiffre calculé pour toi, pas publié tel quel. Ils font le pied de l'image partagée. */
/** garde : ligne gardée en priorité sur l'image de partage (elle porte le calcul du total). */
export function Ligne({ label, valeur, voir, fort, sous, src, estime, garde }: { label: ReactNode; valeur: ReactNode; voir?: { to: string; texte: string }; fort?: boolean; sous?: ReactNode; src?: SourceId[]; estime?: boolean; garde?: boolean }) {
  return (
    <div className="tk-ligne" data-fort={fort || undefined} data-src={src?.join(' ')} data-estime={estime ? 'oui' : undefined} data-partage={garde ? 'garde' : undefined}>
      <span className="tk-ligne__label">{label}</span>
      <span className="tk-ligne__dots" aria-hidden="true" />
      <span className="tk-ligne__val tnum">{valeur}</span>
      {sous && <span className="tk-ligne__voir">{sous}</span>}
      {voir && <span className="tk-ligne__voir"><a href={href(voir.to)}>{voir.texte} →</a></span>}
    </div>
  );
}

export function Recap({ sim, argent }: { sim: Simulateur | null; argent: MonArgent }) {
  const pop = sim?.population.valeur ?? null;
  const parHab = (meur: number) => (pop ? `${frNum((meur * 1e6) / pop, 0)}${NB}€` : null);
  const top = sim ? repartir(sim, 100).slice(0, 5) : [];
  const apd = sim ? usdVersEurParHabitant(sim, recap.aide.total_musd, recap.aide.annee) : null;
  const deficit = -E.solde_budget_general_meur;
  // Budgets annexes et comptes spéciaux ensemble : solde général − solde du budget général (art. 147). Détail (budgets annexes, comptes spéciaux) lu dans recap.json.
  const ecartHorsBudgetGeneral = E.solde_general_meur - E.solde_budget_general_meur;
  const ex = sim?.execution_2025?.missions.filter((m) => m.nom !== HORS_CHAMP) ?? [];
  const voteTot = ex.reduce((a, m) => a + m.vote, 0);
  const depTot = ex.reduce((a, m) => a + m.depense, 0);
  const ecartVote = voteTot > 0 ? (depTot / voteTot - 1) * 100 : null;
  const perso = argent.impot != null;
  const impotArrondi = argent.impot != null && argent.impot > 0 ? Math.round(argent.impot) : null;
  const lienSim = `/mon-argent/${perso ? `?${versParams(argent.reponses)}` : ''}`;
  const F = europe.france_2025;
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Le ticket de la France : le site en un seul ticket</p>
          <h1>Quel est le budget de la{NB}France{NB}?</h1>
          <p className="ui-hero__lead">
            La question : si on additionnait tout ce que montre ce site, qu’est-ce que cela donnerait ? Voici la réponse en {nombreEnLettres(BLOCS_TICKET.length)} blocs, du budget de l’État à l’aide internationale. Chaque ligne renvoie vers la page qui détaille.
          </p>
        </div>
      </section>
      <div className="ui-container ui-recap">
        <Essentiel phrases={[
          <>Le budget de l’État prévoit {md(E.depenses_meur)} de dépenses.</>,
          <>Le déficit de l’État atteint {frNum(E.deficit_a_financer_md, 1)}{NB}Md€ : il est financé par l’emprunt.</>,
          top[0] ? <>Le plus gros poste de dépense est « {court(top[0].nom)} ».</> : <>Le détail par poste est plus bas, sur le ticket.</>,
        ]} />
        <div className="ui-recap__ticket" id="ticket-france" tabIndex={-1}>
          <Metrics title="Ticket de la France" sub="Budget de l’État 2026, chiffres officiels" sources={['lfi2026']}
            lien={() => `${window.location.origin}${href('/ticket-de-la-france/')}${impotArrondi ? `?impot=${impotArrondi}` : ''}`}>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">1. {BLOCS_TICKET[0]}</p>
              <Ligne label="Impôts et taxes, nets" valeur={md(E.recettes_fiscales_nettes_meur)} voir={{ to: '/mon-argent/', texte: 'Ce que toi tu paies' }} />
              <span className="tk-ligne__voir tk-ligne__voir--seul"><a href="#prelevements">Voir tous les prélèvements obligatoires →</a></span>
              <Ligne label="Autres recettes" valeur={md(E.recettes_non_fiscales_meur)} />
              <Ligne label="Reversé aux collectivités et à l’UE" valeur={`−${md(E.prelevements_sur_recettes_meur)}`} sous={<>dont {md(europe.psr_ue.lfi_2026_meur)} pour l’Union européenne</>} />
              <Ligne label="Reste pour l’État" valeur={md(E.recettes_nettes_meur)} fort garde />
              <Ligne label={<>Niches fiscales : recettes auxquelles l’État renonce</>} valeur={md(niches.total_meur)} src={['budgetVert']} sous={<>prévision {niches.meta.annee.replace(' (prévision)', '')}, hors ce ticket</>} voir={{ to: '/niches-fiscales/', texte: 'Voir les plus grosses niches' }} />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">2. {BLOCS_TICKET[1]}</p>
              <Ligne label="Dépenses (loi de finances)" valeur={md(E.depenses_meur)} garde sous={<>total du <Terme t="budget général">budget général</Terme> (article 147). <a href="#ecart-budget">Pourquoi pas {md(recap.ecart_budget.etat_b_hors_remboursements_meur)} ?</a></>} fort />
              {sim && top.map((m) => (
                <Ligne key={m.nom} label={<Bulle contenu={<><strong>{m.nom}</strong><br />{infoMission(sim, m.nom).cest} {infoMission(sim, m.nom).finance}</>}>{court(m.nom)}</Bulle>} valeur={`${frNum(m.montant, 1)}${NB}€`} src={['lfi2026EtatB']} />
              ))}
              <span className="tk-ligne__voir tk-ligne__voir--seul">Chiffres sur 100{NB}€ dépensés. <a href={href('/mon-argent/#missions')}>Toutes les missions →</a></span>
              {sim && <TaPart missions={top.map((m) => m.nom)} impot={impotArrondi} />}
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">3. {BLOCS_TICKET[2]}</p>
              <Ligne label={<><Terme t="déficit">Déficit</Terme> du budget général</>} valeur={md(deficit)} garde sous={<>l’État dépense {md(E.depenses_meur)} et encaisse {md(E.recettes_nettes_meur)}.</>} />
              <Ligne label="Autres comptes de l’État" valeur={`${signe(ecartHorsBudgetGeneral)}${md(Math.abs(ecartHorsBudgetGeneral), 2)}`} garde sous={<>budgets annexes {signe(E.budgets_annexes_meur)}{md(Math.abs(E.budgets_annexes_meur))}, comptes spéciaux {signe(E.comptes_speciaux_meur)}{md(Math.abs(E.comptes_speciaux_meur))} (article 147). Avec eux, le déficit total est de {md(-E.solde_general_meur)}.</>} />
              <Ligne label={<><Terme t="dette publique">Dette publique</Terme>, fin {recap.dette.periode.replace('-Q', '-T')}</>} valeur={`${frNum(recap.dette.md, 1)}${NB}Md€`} src={['eurostat']} sous={<>{frNum(recap.dette.pct_pib, 1)}{NB}% du <Terme t="PIB">PIB</Terme>. Elle compte toutes les <Terme t="administrations publiques">administrations publiques</Terme> (État, Sécurité sociale, collectivités), pas seulement l’État (Eurostat). <a href="#detenteurs">À qui on la doit →</a></>} />
              {ecartVote != null && <Ligne src={['plrg2025']} label="Voté ou dépensé, 2025" valeur={`${ecartVote >= 0 ? '+' : '−'}${frNum(Math.abs(ecartVote), 1)}${NB}%`} sous={<>{frNum(depTot / 1e9, 1)}{NB}Md€ dépensés pour {frNum(voteTot / 1e9, 1)}{NB}Md€ votés, hors remboursements d’impôts</>} voir={{ to: '/mon-argent/#vote-depense', texte: 'Voir l’écart par mission' }} />}
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">4. {BLOCS_TICKET[3]}</p>
              <Ligne label="Versé au budget de l’UE, 2026" valeur={md(europe.psr_ue.lfi_2026_meur)} />
              <Ligne src={['jauneUe']} label="Solde net de la France, 2025" valeur={md(F.solde_comptable_meur)} sous={<>versé {md(F.contribution_nette_meur)}, reçu {md(F.retours_meur)}</>} voir={{ to: '/europe/', texte: 'Voir la page Europe' }} />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">5. {BLOCS_TICKET[4]}</p>
              <Ligne label={<><Terme t="APD">Aide au développement</Terme>, 2024</>} src={['ocde', 'bce', 'insee']} valeur={apd ? md(apd.mEur) : '—'} sous={apd ? <>soit {frNum(apd.parHab, 0)}{NB}€ par habitant (OCDE, converti en euros)</> : undefined} voir={{ to: '/aide/', texte: 'Voir l’aide par pays' }} />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">6. {BLOCS_TICKET[5]}</p>
              <Ligne src={['decp']} label="Marchés avec une seule offre" valeur={`${frNum(recap.marches.taux_offre_unique_pct, 1)}${NB}%`} sous={`marchés de ${recap.marches.annee}, un sur ${Math.round(100 / recap.marches.taux_offre_unique_pct)} environ`} voir={{ to: '/marches/', texte: 'Voir les acheteurs' }} />
              <Ligne src={['achats']} label="Prix unitaires relevés" valeur={`${recap.prix.acheteurs_avec_prix_unitaires}${NB}acheteurs`} sous="échantillon trop petit pour un prix moyen" voir={{ to: '/prix/', texte: 'Voir les prix' }} />
            </div>
            <div className="tk-groupe">
              <p className="tk-groupe__titre">7. {BLOCS_TICKET[6]}</p>
              <Ligne src={['an']} label="Ce que coûte un député" valeur="voir le ticket" voir={{ to: '/deputes/', texte: 'Indemnité, avantages, hémicycle' }} />
            </div>
            <div className="tk-groupe tk-groupe--employeur">
              <p className="tk-groupe__titre">Et toi ?</p>
              {perso
                ? <Ligne src={['lfi2026EtatB', 'impots', 'urssaf', 'insee']} estime label="Tes prélèvements par an" valeur={`${frNum(argent.res.totalToi, 0)}${NB}€`} voir={{ to: lienSim, texte: 'Modifier mes réponses' }} sous={impotArrondi ? <PartagerTicket impot={impotArrondi} /> : undefined} />
                : <Ligne label="Ce que tu paies par an" valeur="···" voir={{ to: '/mon-argent/', texte: 'Calcule-le en 2 minutes' }} />}
            </div>
            <div className="ui-metric ui-metric--primary tk-total" data-src="lfi2026 insee">
              <div className="ui-metric__label">Déficit de l’État en 2026, à financer par l’emprunt</div>
              <div className="ui-metric__big"><Annote>{frNum(E.deficit_a_financer_md, 1)}</Annote><span className="ui-metric__unit">Md€</span></div>
              <div className="ui-metric__hint">{parHab(E.deficit_a_financer_md * 1000) && <>soit {parHab(E.deficit_a_financer_md * 1000)} par habitant. </>}Ce déficit s’ajoute à la dette.</div>
            </div>
          </Metrics>
        </div>
        <PrelevementsObligatoires />
        <DetteDetenteurs />
        <div className="ta-part--bloc"><TaPart missions={[MISSION_DETTE]} impot={impotArrondi} /></div>
        <DetteInterets />
        <div className="ui-prose ui-recap__note">
          <CalculPerimetre>
          <p>Le haut du ticket montre ce que l’État encaisse, le milieu ce qu’il dépense. Quand il dépense plus qu’il n’encaisse, la différence est le <Terme t="déficit">déficit</Terme> : il emprunte pour la payer, et la <Terme t="dette publique">dette</Terme> grossit. Le total en bas est ce déficit.</p>
          <p>Les blocs 1 à 3 parlent de l’État seul, pas de la Sécurité sociale ni des communes. La dette publique du ticket, elle, est celle de toutes les <Terme t="administrations publiques">administrations publiques</Terme>. Le bloc « À qui on doit la dette » porte sur un périmètre plus étroit : les titres négociables de l’État seulement. Les années ne sont pas toutes les mêmes (2026 pour le budget, 2025 pour l’Europe, 2024 pour l’aide) : chaque ligne indique la sienne.</p>
          </CalculPerimetre>
          <CeQueNeDisentPas>
            <li>Les blocs 1 à 3 portent sur l’État seul : ils ne comptent ni la Sécurité sociale ni les communes.</li>
            <li>La dette publique du ticket est celle de toutes les administrations publiques, et le bloc « À qui on doit la dette » ne porte que sur les titres négociables de l’État.</li>
            <li>Les années ne sont pas toutes les mêmes d’un bloc à l’autre : chaque ligne indique la sienne.</li>
          </CeQueNeDisentPas>
          <p id="ecart-budget"><EcartBudget /></p>
          <p className="ui-hero__src">Sources : <a href={E.source_url}>{E.source}</a> ; <a href={recap.dette.source_url}>{recap.dette.source}</a> ; <a href="https://webstat.banque-france.fr/fr/catalogue/det2/">Banque de France, Webstat DET2</a> ; <a href={niches.meta.source_url}>Budget vert du PLF 2026</a> ; <a href={europe.meta.source_url}>Jaune budgétaire 2027</a> ; OCDE (DAC1) ; données des achats publics (DECP). <a href={href('/methode/')}>Méthode</a></p>
        </div>
      </div>
    </>
  );
}
