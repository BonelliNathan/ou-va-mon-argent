import { useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AideApp, Marches, Mode, PrixUnitaires, Sujet } from '../lib/types';
import { frNum, frParts } from '../lib/format';
import { court, MISSION_APD, MISSION_ECOLE, partDe, repartir, usdVersEurParHabitant, type Simulateur } from '../lib/budget';
import type { MonArgent } from '../hooks/useMonArgent';
import { Annote, EASE_OUT, Metric, MetricPrimary, Metrics, Terme } from '../ui';
import { Montant, SimForm } from './MonArgent';
import { lireMontant } from '../hooks/useMonArgent';

type Props = {
  sujet: Sujet; mode: Mode; aide: AideApp | null; marches: Marches | null; prix: PrixUnitaires | null;
  sim: Simulateur | null; argent: MonArgent; onGoArgent: () => void;
};

const COPY: Record<Sujet, { meta: string; title: string }> = {
  argent: { meta: 'Simulateur, impôt sur le revenu 2026 et budget de l’État 2026', title: 'Où va mon argent ?' },
  aide: { meta: 'Aide publique au développement, 2024, source OCDE', title: 'Où va l’aide française à l’étranger ?' },
  marches: { meta: 'Achats publics, offre unique, source data.economie.gouv.fr', title: 'Qui achète sans vraie concurrence ?' },
  prix: { meta: 'Prix à l’unité, premier relevé, documents d’achats publics', title: 'Combien coûte une chaise d’école ?' },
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
  const reduce = useReducedMotion();
  const c = COPY[sujet];
  const fade = reduce
    ? {}
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.45, ease: EASE_OUT } };
  const simple = mode === 'simple';
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={sujet} {...fade} className={`ui-hero__grid${simple || sujet === 'argent' ? '' : ' ui-hero__grid--solo'}`}>
        <div className="ui-hero__text">
          <p className="ui-hero__meta">{c.meta}</p>
          <h1>{nbsp(c.title)}</h1>
          <EnClair {...p} />
          {(sujet === 'aide' || sujet === 'prix') && simple && <MaPart {...p} />}
          {sujet !== 'argent' && <SourcesDe {...p} />}
          {sujet === 'argent' && <SimForm argent={p.argent} />}
          {sujet === 'argent' && <SourcesDe {...p} />}
        </div>
        {(simple || sujet === 'argent') && (
          <div className="ui-hero__metrics" {...(sujet === 'argent' ? { id: 'ton-ticket', tabIndex: -1, role: 'region', 'aria-label': 'Ton ticket : où va ton impôt' } : {})}>
            <HeroMetrics {...p} />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/** La phrase « en clair » : la réponse au titre, avec le chiffre principal, avant tout jargon. */
/** Nom parlé d'une mission pour la phrase d'accueil (« l’école »), sinon son nom court entre guillemets. */
function simpleNom(nom: string): string {
  if (nom === MISSION_ECOLE) return 'l’école';
  if (nom === 'Défense') return 'la défense';
  return `«\u00a0${court(nom)}\u00a0»`;
}

function EnClair({ sujet, aide, marches, prix, sim, argent }: Props) {
  if (sujet === 'argent') {
    if (!sim) return null;
    const base = argent.impot != null && argent.impot > 0 ? argent.impot : 100;
    const [a, b] = repartir(sim, base);
    return (
      <p className="ui-hero__lead">
        {argent.impot == null
          ? <>Sur 100 € d’impôt, environ <Annote>{frNum(a.montant, 0)} €</Annote> vont à {simpleNom(a.nom)} et {frNum(b.montant, 0)} € à {simpleNom(b.nom)}. Tape ton impôt ou choisis un profil pour voir ton ticket.</>
          : <>Sur tes {frNum(base, 0)} € d’impôt, <Annote>{euros(a.montant)}</Annote> vont à «{'\u00a0'}{court(a.nom)}{'\u00a0'}» et {euros(b.montant)} à «{'\u00a0'}{court(b.nom)}{'\u00a0'}», les deux plus gros postes du budget de l’État.</>}
      </p>
    );
  }
  if (sujet === 'aide' && aide && sim) {
    const tot = aide.agregats.find((x) => x.code === 'ALLR')?.net_2024;
    const conv = tot != null ? usdVersEurParHabitant(sim, tot, aide.annee_focus) : null;
    if (tot == null || !conv) return null;
    return (
      <p className="ui-hero__lead">
        En {aide.annee_focus}, la France a donné ou prêté {frNum(conv.mEur / 1000, 1)} milliards d’euros aux pays en développement, soit <Annote>{frNum(conv.parHab, 0)} € par habitant</Annote>.
      </p>
    );
  }
  if (sujet === 'marches' && marches) {
    const t = marches.reference.taux_national_pct;
    return (
      <p className="ui-hero__lead">
        En {marches.meta.annee}, environ <Annote>1 marché public sur {Math.round(100 / t)}</Annote> n’a reçu qu’une seule offre ({frNum(t, 1)}{'\u00a0'}%). Ce n’est pas une preuve d’irrégularité.
      </p>
    );
  }
  if (sujet === 'prix' && prix) {
    const ch = prix.lignes.filter((l) => l.categorie === 'chaise').map((l) => l.prix_ht);
    if (!ch.length) return null;
    return (
      <p className="ui-hero__lead">
        Dans les documents d’achat relevés, une chaise d’école coûte <Annote>entre {frNum(Math.min(...ch), 2)} et {frNum(Math.max(...ch), 2)}{'\u00a0'}€ <Terme t="HT">HT</Terme></Annote> selon l’année et le modèle. Échantillon minuscule : chaque ligne renvoie à sa source.
      </p>
    );
  }
  return null;
}

function SourcesDe({ sujet, aide, marches, prix, sim }: Props) {
  if (sujet === 'argent') return (
    <Sources fiab="estimation, ton avis d’impôt fait foi">
      <Lien href={sim?.budget.source_url ?? 'https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance'}>budget voté 2026</Lien> (<Terme t="LFI">LFI</Terme>, état B),{' '}
      <Lien href="https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf">barème de l’impôt sur le revenu 2026 (impots.gouv)</Lien>,{' '}
      <Lien href="https://www.service-public.gouv.fr/particuliers/vosdroits/F2302">cotisations (service-public)</Lien>
    </Sources>
  );
  if (sujet === 'aide') return (
    <Sources fiab="vérifié">
      <Lien href="https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V?startPeriod=2020&endPeriod=2024&format=csvfilewithlabels">aide par pays {aide?.annee_focus ?? ''}</Lien> (<Terme t="OCDE">OCDE</Terme>),{' '}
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
  const [brouillon, setBrouillon] = useState(argent.saisie.mode === 'impot' ? argent.saisie.impot : '');
  const [annonce, setAnnonce] = useState('');
  const valider = (ev: FormEvent) => {
    ev.preventDefault();
    const n = lireMontant(brouillon);
    if (n == null || !sim) { setAnnonce(''); return; }
    argent.set({ mode: 'impot', impot: brouillon });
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
      <a className="ui-hero__part-link" href={`${import.meta.env.BASE_URL}mon-argent/`}>Simulateur complet (à partir du salaire) →</a>
    </form>
  );
}

/** Ligne « ta part » commune aux tickets des sujets. */
function TaPart({ label, montant, hint }: { label: string; montant: number | null; hint?: ReactNode; onGo?: () => void }) {
  return (
    <Metric
      label={label}
      display={montant == null ? <a className="ui-linkbtn ui-linkbtn--ticket" href={`${import.meta.env.BASE_URL}mon-argent/`}>Calcule-la</a> : euros(montant)}
      hint={hint}
    />
  );
}

function HeroMetrics({ sujet, aide, marches, prix, sim, argent, onGoArgent }: Props) {
  const impot = argent.impot != null && argent.impot > 0 ? argent.impot : null;
  if (sujet === 'argent' && sim) {
    const base = impot ?? 100;
    const parts = repartir(sim, base);
    const top = parts.slice(0, 5);
    const reste = parts.slice(5);
    const d = base < 1000 ? 2 : 0;
    const e = argent.estimation;
    return (
      <Metrics title="Ton ticket" sub="Impôt sur le revenu, réparti comme le budget de l’État 2026">
        <MetricPrimary
          label={impot ? (argent.saisie.mode === 'salaire' ? 'Ton impôt sur le revenu estimé' : 'Ton impôt sur le revenu') : 'Exemple pour 100 € d’impôt'}
          value={base}
          decimals={0}
          unit="€"
          hint={e ? `${frParts(e.ir.parts)} part${e.ir.parts > 1 ? 's' : ''}, revenu net imposable ${frNum(e.ir.revenuNetImposable, 0)} €` : impot ? undefined : 'Saisis ton impôt ou ton salaire à gauche'}
        />
        {top.map((m) => <Metric key={m.nom} label={`dont ${court(m.nom)}`} value={m.montant} decimals={d} unit="€" flow />)}
        <Metric label={`dont les ${reste.length} autres missions`} value={reste.reduce((a, m) => a + m.montant, 0)} decimals={d} unit="€" flow />
      </Metrics>
    );
  }
  if (sujet === 'aide' && aide) {
    const tot = aide.agregats.find((x) => x.code === 'ALLR')?.net_2024 ?? null;
    const afr = aide.packs.afrique.lignes.find((l) => l.code === 'F')?.net_2024 ?? null;
    const multi = aide.multilaterales?.reduce((a, m) => a + (m.net_2024 || 0), 0) ?? null;
    const ukr = aide.pays.find((x) => x.code === 'UKR')?.net_2024 ?? null;
    const conv = tot != null && sim ? usdVersEurParHabitant(sim, tot, aide.annee_focus) : null;
    return (
      <Metrics title={`Ticket : aide ${aide.annee_focus}`} sub="Aide versée par la France, en millions de dollars">
        <MetricPrimary label="Total versé, tous receveurs" value={tot} unit="M $" hint={conv ? `soit ${frNum(conv.mEur / 1000, 1)} milliards d’euros, environ ${frNum(conv.parHab, 0)} € par habitant (1 € = ${frNum(conv.taux, 4)} $ en ${aide.annee_focus}, taux BCE)` : undefined} />
        <Metric label="dont organisations multilatérales" value={multi} unit="M $" hint="Banque mondiale, ONU, UE…" />
        <Metric label="dont Afrique" value={afr} unit="M $" hint="Total Afrique calculé par l’OCDE" />
        <Metric label="dont Ukraine" value={ukr} unit="M $" hint="Hors aide militaire" />
        {sim && <TaPart label="Ta part" montant={impot ? partDe(sim, MISSION_APD, impot) : null} onGo={onGoArgent} hint={`Via la mission « Aide au développement » du budget de l’État.${impot ? ' ' + 'Le total de l’OCDE compte aussi des prêts et la part française du budget de l’UE : il dépasse cette mission.' : ''}`} />}
      </Metrics>
    );
  }
  if (sujet === 'marches' && marches) {
    const r = marches.reference;
    return (
      <Metrics title={`Ticket : marchés ${marches.meta.annee}`} sub="Part des marchés à offre unique">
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
      <Metrics title="Ticket : prix unitaires" sub="Premier relevé, mobilier scolaire">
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
