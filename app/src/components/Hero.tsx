import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { AideApp, Marches, Mode, PrixUnitaires, Sujet } from '../lib/types';
import { frNum } from '../lib/format';
import { MISSION_APD, MISSION_ECOLE, partDe, usdVersEurParHabitant, type Simulateur } from '../lib/budget';
import type { MonArgent } from '../hooks/useMonArgent';
import { Annote, Metric, MetricPrimary, Metrics, Terme } from '../ui';
import { Montant } from './MonArgent';
import { Fin, Questionnaire, TicketComplet } from './Simulateur';
import { suivreCta, suivrePartage } from '../lib/analytics';
import { estVue, questions, type QuestionId } from '../lib/questionnaire';
import { lireMontant } from '../hooks/useMonArgent';

type Props = {
  sujet: Sujet; mode: Mode; aide: AideApp | null; marches: Marches | null; prix: PrixUnitaires | null;
  sim: Simulateur | null; argent: MonArgent; onGoArgent: () => void;
};

const COPY: Record<Sujet, { meta: string; title: string; titleDetaille: string }> = {
  argent: { meta: 'Simulateur 2026 : cotisations, impôts, TVA et taxes', title: 'Où vont mes impôts ? Calcule ta part', titleDetaille: 'Combien je paie d’impôts et de cotisations ?' },
  aide: { meta: 'Aide publique au développement, 2024, source OCDE', title: 'Où va l’aide française à l’étranger ?', titleDetaille: 'Quels pays reçoivent l’aide française ?' },
  marches: { meta: 'Achats publics, offre unique, source data.economie.gouv.fr', title: 'Qui achète sans vraie concurrence ?', titleDetaille: 'Quels acheteurs publics reçoivent une seule offre ?' },
  prix: { meta: 'Prix à l’unité, premier relevé, documents d’achats publics', title: 'Combien coûte une chaise d’école ?', titleDetaille: 'Comment ces prix sont-ils relevés ?' },
};

const euros = (n: number) => `${frNum(n, n < 100 ? 2 : 0)} €`;
/** Espace insécable avant « ? » pour éviter un point d'interrogation orphelin. */
const nbsp = (t: string) => t.replace(/ ([?!:;])/g, '\u00a0$1');

function Lien({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}

/** Ligne des sources et de la fiabilité, avec « Copier le lien » de la vue. */
function Sources({ children, fiab }: { children: ReactNode; fiab: string }) {
  const [copie, setCopie] = useState(false);
  const copier = () => {
    suivrePartage('copy_link');
    navigator.clipboard?.writeText(window.location.href).then(() => { setCopie(true); window.setTimeout(() => setCopie(false), 2500); }).catch(() => {});
  };
  return (
    <p className="ui-hero__src">
      <span>Sources : {children}.</span> <span>Fiabilité : {fiab}.</span>{' '}
      <button type="button" className="ui-linkbtn" onClick={copier}>Copier le lien de cette vue</button>
      <span className="ui-hero__copied" role="status" aria-live="polite">{copie ? 'Lien copié.' : ''}</span>
    </p>
  );
}

export function Hero(p: Props) {
  const { sujet, mode } = p;
  const c = COPY[sujet];
  // Changement de sujet dans l'application : fondu CSS (.ui-swap) ; pas au premier affichage (ouverture en cascade).
  const [premier] = useState(sujet);
  const fondu = sujet !== premier ? ' ui-swap' : '';
  const simple = mode === 'simple';
  // « Mon argent » : le questionnaire occupe l'écran ; à la fin il disparaît et le ticket s'imprime à sa place.
  const { reponses } = p.argent;
  const toutVu = questions(mode).every((q) => estVue(q, reponses));
  const [fin, setFin] = useState(toutVu);
  const [depart, setDepart] = useState<QuestionId | undefined>();
  const focusTicket = useRef(false);
  useEffect(() => { if (fin && !toutVu) setFin(false); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fin && focusTicket.current) { focusTicket.current = false; document.getElementById('ton-ticket')?.focus(); }
  }, [fin]);
  const terminer = () => {
    // Rejoue l'impression : main.tsx la marque « faite » une fois par chargement, on la ré-arme à chaque arrivée sur le ticket.
    const de = document.documentElement;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      de.removeAttribute('data-ticket-imprime');
      de.style.removeProperty('--deja');
      window.setTimeout(() => de.setAttribute('data-ticket-imprime', ''), 2500);
    }
    focusTicket.current = true;
    setDepart(undefined);
    setFin(true);
  };
  const modifier = () => { setDepart(questions(mode)[0]); setFin(false); };
  const ticket = sujet === 'argent' ? fin : simple;
  return (
      <div key={sujet} className={`ui-hero__grid${ticket ? '' : ' ui-hero__grid--solo'}${fondu}`}>
        <div className="ui-hero__text">
          <p className="ui-hero__meta">{c.meta}</p>
          <h1>{nbsp(simple ? c.title : c.titleDetaille)}</h1>
          <EnClair {...p} />
          {(sujet === 'aide' || sujet === 'prix') && simple && <MaPart {...p} />}
          {sujet !== 'argent' && <SourcesDe {...p} />}
          {sujet === 'argent' && !fin && <Questionnaire argent={p.argent} depart={depart} onFin={terminer} />}
          {sujet === 'argent' && <SourcesDe {...p} />}
        </div>
        {ticket && (
          <div className={sujet === 'argent' ? 'ui-hero__metrics ui-hero__metrics--ticket' : 'ui-hero__metrics'} {...(sujet === 'argent' ? { id: 'ton-ticket', tabIndex: -1, role: 'region', 'aria-label': 'Ton ticket : tout ce que tu paies' } : {})}>
            <HeroMetrics {...p} />
          </div>
        )}
        {sujet === 'argent' && fin && <div className="ui-hero__fin"><Fin argent={p.argent} onModifier={modifier} /></div>}
      </div>
  );
}

/** La phrase « en clair » : la réponse au titre, avec le chiffre principal, avant tout jargon. */
function EnClair({ sujet, aide, marches, prix, sim }: Props) {
  if (sujet === 'argent') {
    return (
      <p className="ui-hero__lead ui-hero__lead--sim">
        Cotisations, impôt sur le revenu, TVA, taxes sur le carburant, le tabac ou ta maison&nbsp;: réponds à quelques questions, le ticket additionne tout ce que tu paies, puis montre où va ton impôt.
      </p>
    );
  }
  if (sujet === 'aide' && aide && sim) {
    const c = aide.canaux_2024;
    const conv = c ? usdVersEurParHabitant(sim, c.total, aide.annee_focus) : null;
    const dir = c ? usdVersEurParHabitant(sim, c.bilateral, aide.annee_focus) : null;
    const org = c ? usdVersEurParHabitant(sim, c.multilateral, aide.annee_focus) : null;
    const ue = c ? usdVersEurParHabitant(sim, c.ue_institutions, aide.annee_focus) : null;
    if (!c || !conv || !dir || !org || !ue) return null;
    return (
      <p className="ui-hero__lead">
        En {aide.annee_focus}, la France a payé {frNum(conv.mEur / 1000, 1)} milliards d’euros pour l’<Terme t="APD">aide au développement</Terme>, soit <Annote>{frNum(conv.parHab, 0)}{'\u00a0'}€ par habitant</Annote> : {frNum(dir.mEur / 1000, 1)} en direct (<Terme t="aide bilatérale">aide bilatérale</Terme>) et {frNum(org.mEur / 1000, 1)} versés à des <Terme t="aide multilatérale">organisations internationales</Terme>, dont {frNum(ue.mEur / 1000, 1)} via l’Union européenne. L’argent qui vient d’autres pays n’est pas compté.
      </p>
    );
  }
  if (sujet === 'marches' && marches) {
    const t = marches.reference.taux_national_pct;
    return (
      <p className="ui-hero__lead">
        En {marches.meta.annee}, environ <Annote>1 marché public sur {Math.round(100 / t)}</Annote> n’a reçu qu’<Terme t="offre unique">une seule offre</Terme> ({frNum(t, 1)}{'\u00a0'}%). Ce n’est pas une preuve d’irrégularité.
      </p>
    );
  }
  if (sujet === 'prix' && prix) {
    const ch = prix.lignes.filter((l) => l.categorie === 'chaise').map((l) => l.prix_ht);
    if (!ch.length) return null;
    return (
      <p className="ui-hero__lead">
        Dans les <Terme t="document d’achat">documents d’achat</Terme> relevés, une chaise d’école coûte <Annote>entre {frNum(Math.min(...ch), 2)} et {frNum(Math.max(...ch), 2)}{'\u00a0'}€{'\u00a0'}<Terme t="HT">HT</Terme></Annote> selon l’année et le modèle. Échantillon minuscule : chaque ligne renvoie à sa source.
      </p>
    );
  }
  return null;
}

function SourcesDe({ sujet, aide, marches, prix, sim }: Props) {
  if (sujet === 'argent') return (
    <Sources fiab="estimation, tes avis et fiches de paie font foi">
      <Lien href={sim?.budget.source_url ?? 'https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance'}>budget voté 2026</Lien> (<Terme t="LFI">LFI</Terme>, état B),{' '}
      <Lien href="https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf">barème de l’impôt sur le revenu 2026 (impots.gouv)</Lien>,{' '}
      <Lien href="https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html">cotisations 2026 (Urssaf)</Lien>,{' '}
      <Lien href="https://www.insee.fr/fr/statistiques/fichier/2830276/econ-gen-conso-menage-fonction-2.xlsx">consommation des ménages 2025 (Insee)</Lien>
    </Sources>
  );
  if (sujet === 'aide') return (
    <Sources fiab="vérifié">
      <Lien href="https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V?startPeriod=2020&endPeriod=2024&format=csvfilewithlabels">aide par pays {aide?.annee_focus ?? ''}</Lien> et <Lien href="https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC1@DF_DAC1,1.8/FRA.">flux par canal</Lien> (<Terme t="OCDE">OCDE</Terme>),{' '}
      <Lien href={sim?.change.source_url ?? 'https://data.ecb.europa.eu/data/datasets/EXR/EXR.A.USD.EUR.SP00.A'}>taux de change BCE</Lien>,{' '}
      <Lien href={sim?.population.source_url ?? 'https://www.insee.fr/fr/statistiques/5225246'}>population INSEE au 1er janvier 2026</Lien>
    </Sources>
  );
  if (sujet === 'marches') return (
    <Sources fiab={marches?.meta.fiabilite ?? 'vérifié'}>
      <Lien href="https://data.economie.gouv.fr/explore/dataset/decp-2022-marches-valides/">données des achats publics</Lien> (<Terme t="DECP">DECP</Terme>, data.economie.gouv.fr)
    </Sources>
  );
  return (
    <Sources fiab={prix?.meta ? 'vérifié, très petit échantillon' : 'vérifié'}>documents d’achat publiés par les acheteurs (liens dans le tableau)</Sources>
  );
}

/** Part de l'impôt pour la mission liée au sujet (null : pas de part calculable, ex. commande publique). */
function partSujet(sujet: Sujet, sim: Simulateur, impot: number): { montant: number; mission: string } | null {
  const mission = sujet === 'aide' ? MISSION_APD : sujet === 'prix' ? MISSION_ECOLE : null;
  const montant = mission ? partDe(sim, mission, impot) : null;
  return mission && montant != null ? { montant, mission } : null;
}

/** Mini-formulaire du hero : même saisie et même mémorisation que le simulateur ; remplit la ligne « Ta part » du ticket. */
function MaPart({ sujet, sim, argent }: Props) {
  const [brouillon, setBrouillon] = useState(argent.reponses.impot != null ? String(argent.reponses.impot) : '');
  const [annonce, setAnnonce] = useState('');
  const valider = (ev: FormEvent) => {
    ev.preventDefault();
    const n = lireMontant(brouillon);
    if (n == null || !sim) { setAnnonce(''); return; }
    argent.set({ impot: n });
    const r = partSujet(sujet, sim, n);
    setAnnonce(r
      ? `Ta part : ${euros(r.montant)} pour la mission ${r.mission}, sur ${euros(n)} d’impôt.`
      : `Impôt retenu : ${euros(n)}. Ta part n’est pas calculée pour la commande publique (montants non additionnables) ; elle l’est dans Aide, Prix et le simulateur.`);
  };
  return (
    <form className="ui-hero__part" onSubmit={valider} aria-label="Calculer ma part">
      <div className="ui-hero__part-row">
        <Montant label="Combien paies-tu d’impôt sur le revenu (€ par an) ?" value={brouillon} onChange={setBrouillon} placeholder="ex. 2 340" dataAttr="data-hero-impot" />
        <button type="submit" className="ui-btn ui-btn--primary" data-hero-calculer>Calculer ma part</button>
      </div>
      <p className="ui-hero__part-out" role="status" aria-live="polite" data-hero-annonce>{annonce}</p>
      <a className="ui-hero__part-link" href={`${import.meta.env.BASE_URL}mon-argent/`} onClick={() => suivreCta('hero_simulateur_complet')}>Simulateur complet (à partir du salaire) →</a>
    </form>
  );
}

/** Ligne « ta part » commune aux tickets des sujets. */
function TaPart({ label, montant, hint }: { label: string; montant: number | null; hint?: ReactNode; onGo?: () => void }) {
  return (
    <Metric
      label={label}
      display={montant == null ? <a className="ui-linkbtn ui-linkbtn--ticket" href={`${import.meta.env.BASE_URL}mon-argent/`} onClick={() => suivreCta('hero_calcule_la')}>Calcule-la</a> : euros(montant)}
      hint={hint}
    />
  );
}

/** Bloc titré du ticket (mêmes classes que le simulateur : .tk-groupe). */
function Groupe({ g, titre, children }: { g: string; titre: string; children: ReactNode }) {
  return (
    <div className={`tk-groupe tk-groupe--${g}`}>
      <p className="tk-groupe__titre">{titre}</p>
      {children}
    </div>
  );
}

function HeroMetrics({ sujet, aide, marches, prix, sim, argent, onGoArgent }: Props) {
  const impot = argent.impot != null && argent.impot > 0 ? argent.impot : null;
  if (sujet === 'argent') return <TicketComplet argent={argent} sim={sim} />;
  if (sujet === 'aide' && aide?.canaux_2024) {
    const c = aide.canaux_2024;
    const conv = sim ? usdVersEurParHabitant(sim, c.total, aide.annee_focus) : null;
    const afr = aide.packs.afrique.lignes.find((l) => l.code === 'F');
    const ukr = aide.pays.find((x) => x.code === 'UKR');
    const enFrance = c.en_france_etudiants + c.en_france_refugies_et_autres;
    const psrMd = aide.ue?.budget_ue_2024.psr_ue_execute_md_eur;
    return (
      <Metrics title={`Ticket : aide ${aide.annee_focus}`} sub="Ce que la France paie, en millions de dollars" source={`Sources : OCDE (DAC1 et DAC2A ${aide.annee_focus}), BCE, Insee`}>
        <MetricPrimary label="Aide au développement payée par la France" value={c.total} unit="M $" hint={<>{conv ? `Soit ${frNum(conv.mEur / 1000, 1)} milliards d’euros, environ ${frNum(conv.parHab, 0)} € par habitant (1 € = ${frNum(conv.taux, 4)} $ en ${aide.annee_focus}, taux BCE). ` : ''}= en direct + via les organisations, net des prêts remboursés.</>} />
        <Groupe g="direct" titre="En direct : aide bilatérale">
          <Metric label="Aide bilatérale" value={c.bilateral} unit="M $" hint={`Versée par la France à des pays en développement, avec les opérateurs de l’État (AFD…). Dont ${frNum(enFrance, 0)} M $ dépensés en France (bourses, accueil de réfugiés) et ${frNum(c.en_france_administration, 0)} M $ de frais d’administration comptés à part.`} />
        </Groupe>
        <Groupe g="indirect" titre="Indirectement : organisations internationales">
          <Metric label="Contributions aux organisations" value={c.multilateral} unit="M $" hint="Payées sur le budget de l’État, donc par nos impôts. L’OCDE les compte comme aide de la France." />
          <Metric dont label="Union européenne" value={c.ue_institutions} unit="M $" hint={<>Part de l’aide de l’UE que l’OCDE impute à la France, financée par notre contribution au budget européen{psrMd ? ` (${frNum(psrMd, 1)} Md€ en 2024)` : ''}. <a href={`${import.meta.env.BASE_URL}europe/`}>Page Europe</a>. Calcul de l’OCDE, pas une ligne du budget français.</>} />
          <Metric dont label="Autres organisations" value={c.multilateral - c.ue_institutions} unit="M $" hint="Banque mondiale, ONU, banques de développement, FMI… (reste du total)" />
        </Groupe>
        <Groupe g="pretsdons" titre="Dons et prêts, dans l’aide bilatérale">
          <Metric dont label="Dons" value={c.bilateral_dons} unit="M $" hint="Comprend les dépenses faites en France (bourses, réfugiés)" />
          <Metric dont label="Prêts versés" value={c.bilateral_prets_bruts} unit="M $" hint="Un prêt est remboursé : son coût pour les impôts n’est pas ce montant, et ces données ne l’isolent pas" />
          <Metric dont label="Prêts remboursés" value={c.bilateral_remboursements} unit="M $" hint="Reçus par la France en 2024, déduits du total" />
          <Metric dont label="Dons récupérés" value={c.bilateral_recouvrements_dons} unit="M $" hint="Recouvrements sur des dons passés, déduits du total" />
        </Groupe>
        <Groupe g="repartition" titre="Répartition OCDE par zone : ne s’additionne pas">
          {afr && <Metric label="Afrique" value={afr.net_2024} unit="M $" hint={`Aide bilatérale. L’OCDE impute en plus ${frNum(afr.multi_2024 ?? 0, 0)} M $ des organisations : ce n’est pas un virement français.`} />}
          {ukr && <Metric label="Ukraine" value={ukr.net_2024} unit="M $" hint={`Aide bilatérale hors aide militaire. L’OCDE impute en plus ${frNum(ukr.multi_2024 ?? 0, 0)} M $ des organisations, dont l’UE : ce n’est pas un virement français.`} />}
        </Groupe>
        {sim && <TaPart label="Ta part" montant={impot ? partDe(sim, MISSION_APD, impot) : null} onGo={onGoArgent} hint={`Via la mission « Aide publique au développement » du budget de l’État.${impot ? ' Elle ne couvre pas la part financée via l’Union européenne, ni les bourses et l’accueil des réfugiés comptés par l’OCDE : le total ci-dessus est plus large.' : ''}`} />}
      </Metrics>
    );
  }
  if (sujet === 'marches' && marches) {
    const r = marches.reference;
    return (
      <Metrics title={`Ticket : marchés ${marches.meta.annee}`} sub="Part des marchés à offre unique" source="Source : données des achats publics (DECP, data.economie.gouv.fr)">
        <MetricPrimary label="Marchés à offre unique" value={r.taux_national_pct} decimals={1} unit="%" hint={`France entière, ${marches.meta.annee}, marchés dont le nombre d’offres est connu`} />
        <Metric label="Sans les achats non mis en concurrence" value={r.taux_national_hors_spmc_pct} decimals={1} unit="%" hint="Procédures « sans publicité ni mise en concurrence » retirées" />
        {r.taux_robuste_national_pct != null && <Metric label="Gros marchés seulement" value={r.taux_robuste_national_pct} decimals={1} unit="%" hint="40 000 € et plus, hors accords-cadres et centrales d’achat" />}
      </Metrics>
    );
  }
  if (sujet === 'prix' && prix) {
    const acheteurs = new Set(prix.lignes.map((l) => l.acheteur)).size;
    const ch = prix.lignes.filter((l) => l.categorie === 'chaise').map((l) => l.prix_ht);
    return (
      <Metrics title="Ticket : prix unitaires" sub="Premier relevé, mobilier scolaire" source="Source : documents d’achat publiés par les acheteurs">
        {ch.length > 0 && (
          <MetricPrimary label="Chaise d’école : prix relevés" unit="€ HT" hint={`${ch.length} lignes, selon l’année et le modèle`}>
            <span className="tnum">{frNum(Math.min(...ch), 2)}</span><span className="ui-metric__a"> à </span><span className="tnum">{frNum(Math.max(...ch), 2)}</span>
          </MetricPrimary>
        )}
        <Metric label="Lignes de prix relevées" value={prix.lignes.length} hint="Chaque ligne cite sa pièce source" />
        <Metric label="Acheteurs" value={acheteurs} hint="Échantillon non représentatif" />
        {sim && <TaPart label="Ta part" montant={impot ? partDe(sim, MISSION_ECOLE, impot) : null} onGo={onGoArgent} hint={`Via la mission « ${MISSION_ECOLE} » de l’État. Les chaises relevées sont achetées par des communes (Vélizy, Saint-Carreuc) sur leur budget, pas par cette mission de l’État.`} />}
      </Metrics>
    );
  }
  return (
    <div className="ui-ticket" aria-busy="true">
      <div className="ui-skeleton" style={{ height: 220 }} />
    </div>
  );
}
