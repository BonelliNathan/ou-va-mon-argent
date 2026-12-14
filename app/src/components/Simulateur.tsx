// Simulateur complet « Où va mon argent » : questionnaire (une question par écran) et ticket qui se remplit en direct.
// Calcul : src/lib/fiscalite.ts (moteur) et src/lib/questionnaire.ts (réponses, moyennes, adresse). Tout reste dans le navigateur.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { frNum } from '../lib/format';
import { PARAMS, type Ligne } from '../lib/fiscalite';
import { estVue, questions, statutDe, versParams, type QuestionId, type Reponses } from '../lib/questionnaire';
import { lireMontant, type MonArgent } from '../hooks/useMonArgent';
import { totalNet, type Simulateur } from '../lib/budget';
import europe from '../data/europe.json';
import { Bulle, MetricPrimary, Metrics, Tabs } from '../ui';
import { suivreCta, suivrePartage, track, trackUneFois } from '../lib/analytics';
import { proprietesResultat, proprietesSoumission } from '../lib/suiviSimulateur';

const eur = (n: number) => `${frNum(Math.round(n))} €`;
const BASE = import.meta.env.BASE_URL;
const MODES = [
  { value: 'simple' as const, label: 'Simple, 6 questions', short: 'Simple' },
  { value: 'detaille' as const, label: 'Détaillé, 11 questions', short: 'Détaillé' },
];
const TITRES: Record<QuestionId, string> = {
  statut: 'Tu travailles comment ?',
  foyer: 'Tu vis seul ou en couple ?',
  revenu: 'Combien gagnes-tu par mois ?',
  courses: 'Combien dépenses-tu en courses par mois ?',
  logement: 'Tu es locataire ou propriétaire ?',
  residence: 'As-tu une résidence secondaire ?',
  voiture: 'As-tu une voiture ?',
  tabac: 'Tu fumes ?',
  placements: 'Tes placements et locations, par an',
  assurances: 'Tes assurances, par an',
  impot: 'Connais-tu ton impôt sur le revenu ?',
};

/* ---------- Petits champs ---------- */
function Choix<T extends string | number>({ options, value, onChange, label, attr }: { options: { v: T; l: string }[]; value: T | undefined | 'nsp'; onChange: (v: T) => void; label: string; attr?: string }) {
  return (
    <div className="sim-choix" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" className="sim-choix__btn" aria-pressed={value === o.v} onClick={() => onChange(o.v)} {...(attr ? { [attr]: String(o.v) } : {})}>{o.l}</button>
      ))}
    </div>
  );
}

/** Champ de montant : la valeur valide est envoyée dès la frappe (le ticket suit), vide = « je ne sais pas ». */
function Champ({ label, value, onChange, unite, aide, placeholder, attr, autoFocus }: { label: string; value: number | 'nsp' | undefined; onChange: (v: number | undefined) => void; unite: string; aide?: string; placeholder?: string; attr?: string; autoFocus?: boolean }) {
  const id = useId();
  const [txt, setTxt] = useState(typeof value === 'number' ? String(value).replace('.', ',') : '');
  const invalide = txt.trim() !== '' && lireMontant(txt) == null;
  return (
    <div className="sim-champ">
      <label htmlFor={id} className="sim-champ__label">{label}</label>
      <div className="sim-champ__ligne">
        <input id={id} className="ui-input sim-champ__input" inputMode="decimal" autoComplete="off" value={txt} placeholder={placeholder} autoFocus={autoFocus}
          aria-invalid={invalide || undefined} aria-describedby={aide || invalide ? `${id}-a` : undefined} {...(attr ? { [attr]: true } : {})}
          onChange={(e) => { setTxt(e.target.value); const n = lireMontant(e.target.value); onChange(n ?? undefined); }} />
        <span className="sim-champ__unite">{unite}</span>
      </div>
      <p id={`${id}-a`} className={invalide ? 'sim-champ__aide is-err' : 'sim-champ__aide'}>{invalide ? 'Écris un nombre, par exemple 1 850.' : aide ?? '\u00a0'}</p>
    </div>
  );
}

/* ---------- Questionnaire ---------- */
export function Questionnaire({ argent, depart, onFin }: { argent: MonArgent; depart?: QuestionId; onFin: () => void }) {
  const { reponses: r, set, mode } = argent;
  const liste = questions(mode);
  const premiere = () => liste.find((q) => !estVue(q, r)) ?? 'fin';
  const [cur, setCur] = useState<QuestionId | 'fin'>(depart ?? premiere);
  const titreRef = useRef<HTMLDivElement>(null);
  const aBouge = useRef(depart !== undefined); // retour depuis le ticket : le focus revient sur la question
  // Changement de mode : on garde les réponses, on reprend à la première question pas encore vue.
  useEffect(() => { if (cur === 'fin' ? premiere() !== 'fin' : !liste.includes(cur)) setCur(premiere()); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { trackUneFois('simulateur-demarre', 'simulator_started', { mode }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cur === 'fin') { track('simulator_submitted', proprietesSoumission(r, mode)); onFin(); } else if (aBouge.current) titreRef.current?.focus({ preventScroll: true }); }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps
  const idx = cur === 'fin' ? liste.length : liste.indexOf(cur);
  const aller = (q: QuestionId | 'fin') => { aBouge.current = true; setCur(q); };
  /** Ce qui n'a pas été répondu sur l'écran courant devient « Je ne sais pas ». */
  const completer = (q: QuestionId, tout: boolean): Partial<Reponses> => {
    const nsp = <K extends keyof Reponses>(k: K) => (tout || r[k] === undefined ? { [k]: 'nsp' } : {});
    switch (q) {
      case 'statut': return nsp('statut');
      case 'foyer': return { ...nsp('situation'), ...(tout ? { enfants: 0 } : {}) };
      case 'revenu': {
        const st = statutDe(r);
        const p: Partial<Reponses> = st === 'ae' ? { ...nsp('aeCa') } : { ...nsp('revenu') };
        if (st === 'fonctionnaire') Object.assign(p, nsp('primes'));
        if (mode === 'detaille' && st === 'salarie') Object.assign(p, nsp('taille'));
        if (r.situation === 'couple') Object.assign(p, nsp('revenu2'));
        return p;
      }
      case 'courses': return nsp('courses');
      case 'logement': return { ...nsp('logement'), ...(r.logement === 'proprietaire' && !tout ? nsp('taxeFonciere') : {}) };
      case 'residence': return { ...nsp('residence'), ...(r.residence === 'oui' ? nsp('th') : {}) };
      case 'voiture': return { ...nsp('voiture'), ...(r.voiture === 'oui' ? nsp('carburant') : {}) };
      case 'tabac': return nsp('tabac');
      case 'placements': return { placements: tout ? 'nsp' : 'vu' };
      case 'assurances': return { assurances: tout ? 'nsp' : 'vu' };
      case 'impot': return tout ? { impot: undefined, aides: 0 } : (r.impot === undefined && r.aides === undefined ? { aides: 0 } : {});
    }
  };
  const suivant = (tout: boolean) => {
    if (cur === 'fin') return;
    track('simulator_step_completed', { question: cur, step_index: idx, skipped: tout });
    set(completer(cur, tout));
    aller(liste[idx + 1] ?? 'fin');
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); suivant(false); };
  const total = argent.res.lignes.filter((l) => l.groupe !== 'employeur' && visible(l, argent)).reduce((a, l) => a + l.montant, 0);

  return (
    <div className="sim" data-sim ref={titreRef} tabIndex={-1}>
      <div className="sim__tete">
        <nav aria-label="Version du questionnaire">
          <Tabs items={MODES} value={mode} label="Version du questionnaire" variant="brand" dataAttr="data-sim-mode" hrefOf={(m) => `${BASE}${m === 'simple' ? 'mon-argent/' : 'mon-argent/detaille/'}`} />
        </nav>
        <p className="sim__prive">Tes réponses restent dans ton navigateur&nbsp;: tout est calculé ici.</p>
      </div>
      <div className="sim__progres">
        <span className="sim__etape tnum" aria-live="polite">{`Question ${Math.min(idx + 1, liste.length)} sur ${liste.length}`}</span>
        <span className="sim__barre" aria-hidden="true"><i style={{ transform: `scaleX(${idx / liste.length})` }} /></span>
        <span className="sim__provisoire tnum">{`Pour l’instant : ${eur(total)} par an`}</span>
      </div>
      {cur !== 'fin' && (
        <form className="sim__q" onSubmit={onSubmit} key={`${mode}-${cur}`} aria-labelledby="sim-q-titre" noValidate>
          <h2 id="sim-q-titre" className="sim__titre">{TITRES[cur]}</h2>
          <div className="sim__corps"><Question q={cur} argent={argent} /></div>
          <div className="sim__nav">
            <button type="submit" className="ui-btn ui-btn--primary" data-sim-suivant>{idx === liste.length - 1 ? 'Voir mon ticket' : 'Suivant'}</button>
            <button type="button" className="ui-btn ui-btn--secondary" onClick={() => suivant(true)} data-sim-nsp>Je ne sais pas</button>
            <button type="button" className="ui-btn ui-btn--ghost sim__retour" onClick={() => aller(liste[idx - 1])} disabled={idx === 0} data-sim-retour>Retour</button>
          </div>
        </form>
      )}
    </div>
  );
}

function Question({ q, argent }: { q: QuestionId; argent: MonArgent }) {
  const { reponses: r, set, mode } = argent;
  const couple = r.situation === 'couple';
  const st = statutDe(r);
  switch (q) {
    case 'statut': return (
      <>
        <Choix label="Statut" value={r.statut} onChange={(v) => set({ statut: v })} attr="data-sim-statut"
          options={[{ v: 'salarie', l: 'Salarié du privé' }, { v: 'fonctionnaire', l: 'Fonctionnaire' }, { v: 'ae', l: 'Micro-entrepreneur' }]} />
        <p className="sim__aide">Retraite, chômage, études : pas encore prévus. Choisis «&nbsp;Je ne sais pas&nbsp;» pour une estimation au salaire médian.</p>
      </>
    );
    case 'foyer': return (
      <>
        <Choix label="Situation" value={r.situation} onChange={(v) => set({ situation: v })} attr="data-sim-situation"
          options={[{ v: 'seul', l: 'Seul ou seule' }, { v: 'couple', l: 'En couple, marié ou pacsé' }]} />
        <p className="sim__sous">Enfants à charge</p>
        <Choix label="Enfants à charge" value={r.enfants ?? 0} onChange={(v) => set({ enfants: v })} attr="data-sim-enfants"
          options={[0, 1, 2, 3, 4].map((n) => ({ v: n, l: n === 4 ? '4 ou +' : String(n) }))} />
        <p className="sim__aide">Pour l’impôt, seuls les couples mariés ou pacsés déclarent ensemble.</p>
      </>
    );
    case 'revenu': {
      const net = !!r.revenuNet;
      const unite = (
        <Choix label="Brut ou net" value={net ? 'net' : 'brut'} onChange={(v) => set({ revenuNet: v === 'net' })} attr="data-sim-net"
          options={[{ v: 'brut', l: 'Brut' }, { v: 'net', l: 'Net avant impôt' }]} />
      );
      return (
        <>
          {st === 'ae' ? (
            <>
              <label className="sim-champ__label" htmlFor="sim-act">Ton activité</label>
              <select id="sim-act" className="ui-select" value={r.aeActivite ?? 'services_bic'} onChange={(e) => set({ aeActivite: e.target.value as Reponses['aeActivite'] })}>
                <option value="vente">Vente de marchandises</option>
                <option value="services_bic">Services commerciaux ou artisanaux</option>
                <option value="bnc">Profession libérale</option>
                <option value="bnc_cipav">Profession libérale (Cipav)</option>
              </select>
              <Champ label="Chiffre d’affaires par an" unite="€ / an" value={r.aeCa} onChange={(v) => set({ aeCa: v })} placeholder="ex. 30 000" attr="data-sim-ca" />
              <label className="ui-check"><input type="checkbox" checked={!!r.aeVl} onChange={(e) => set({ aeVl: e.target.checked })} /><span>J’ai choisi le versement libératoire de l’impôt</span></label>
            </>
          ) : (
            <>
              {unite}
              <Champ label={st === 'fonctionnaire' ? 'Traitement indiciaire, par mois' : couple ? 'Ton salaire, par mois' : 'Ton salaire, par mois'} unite="€ / mois" value={r.revenu} onChange={(v) => set({ revenu: v })}
                placeholder={net ? 'ex. 1 850' : 'ex. 2 400'} aide={st === "fonctionnaire" ? "Ligne « traitement brut » de ta fiche de paie." : "Sur ta fiche de paie. Un ordre de grandeur suffit."} attr="data-sim-revenu" />
              {st === 'salarie' && !r.revenuNet && (
                <button type="button" className="ui-linkbtn sim__raccourci" onClick={() => set({ revenu: PARAMS.smic.annuel_brut / 12 })} data-sim-smic>Je suis au Smic (1&nbsp;897&nbsp;€ brut)</button>
              )}
              {st === 'fonctionnaire' && <Champ label="Primes et indemnités, par mois" unite="€ / mois" value={r.primes} onChange={(v) => set({ primes: v })} placeholder="ex. 400" />}
              {mode === 'detaille' && st === 'salarie' && (
                <>
                  <label className="sim-champ__label" htmlFor="sim-taille">Taille de ton entreprise</label>
                  <select id="sim-taille" className="ui-select" value={r.taille ?? 'nsp'} onChange={(e) => set({ taille: e.target.value as Reponses['taille'] })}>
                    <option value="nsp">Je ne sais pas</option>
                    <option value="moins11">Moins de 11 salariés</option>
                    <option value="11a49">11 à 49 salariés</option>
                    <option value="50plus">50 salariés et plus</option>
                  </select>
                </>
              )}
            </>
          )}
          {couple && <Champ label="Salaire de ton ou ta conjointe, par mois" unite="€ / mois" value={r.revenu2} onChange={(v) => set({ revenu2: v })} placeholder="0 s’il ou elle ne travaille pas" attr="data-sim-revenu2" />}
        </>
      );
    }
    case 'courses': return (
      <>
        <Choix label="Montants courants" value={r.courses} onChange={(v) => set({ courses: v })} attr="data-sim-courses"
          options={[200, 400, 600, 800].map((v) => ({ v, l: `${v} €` }))} />
        <Champ key={String(r.courses)} label="Ou ton montant" unite="€ / mois" value={r.courses} onChange={(v) => set({ courses: v })} aide="Alimentation et boissons pour tout le foyer." placeholder="ex. 450" />
      </>
    );
    case 'logement': return (
      <>
        <Choix label="Logement" value={r.logement} onChange={(v) => set({ logement: v })} attr="data-sim-logement"
          options={[{ v: 'locataire', l: 'Locataire' }, { v: 'proprietaire', l: 'Propriétaire' }]} />
        <div className={r.logement === 'proprietaire' ? undefined : 'sim__cache'}>
          <Champ label="Ta taxe foncière, si tu la connais" unite="€ / an" value={r.taxeFonciere} onChange={(v) => set({ taxeFonciere: v })} placeholder={`moyenne : ${frNum(PARAMS.taxe_fonciere_moyenne)}`} aide="Sinon, on prend la moyenne 2025 (DGFiP)." />
        </div>
      </>
    );
    case 'residence': return (
      <>
        <Choix label="Résidence secondaire" value={r.residence} onChange={(v) => set({ residence: v })} options={[{ v: 'non', l: 'Non' }, { v: 'oui', l: 'Oui' }]} />
        <div className={r.residence === 'oui' ? undefined : 'sim__cache'}>
          <Champ label="Sa taxe d’habitation, si tu la connais" unite="€ / an" value={r.th} onChange={(v) => set({ th: v })} placeholder={`moyenne : ${frNum(PARAMS.th_residence_secondaire_moyenne)}`} />
        </div>
      </>
    );
    case 'voiture': return (
      <>
        <Choix label="Voiture" value={r.voiture} onChange={(v) => set({ voiture: v })} attr="data-sim-voiture" options={[{ v: 'non', l: 'Non' }, { v: 'oui', l: 'Oui' }]} />
        <div className={r.voiture === 'oui' ? undefined : 'sim__cache'}>
          <Champ label="Carburant par mois" unite="€ / mois" value={r.carburant} onChange={(v) => set({ carburant: v })} placeholder={`moyenne : ${frNum(PARAMS.carburant.moyenne_par_menage_eur_an / 12)}`} aide="Environ la moitié du prix d’un plein part en taxes." />
        </div>
      </>
    );
    case 'tabac': return (
      <>
        <Choix label="Paquets par semaine" value={r.tabac} onChange={(v) => set({ tabac: v })} attr="data-sim-tabac"
          options={[{ v: 0, l: 'Non' }, { v: 1, l: '1 paquet par semaine' }, { v: 3, l: '3 par semaine' }, { v: 7, l: '1 par jour' }]} />
        <p className="sim__aide">Sur un paquet à 12,43&nbsp;€, environ 10,40&nbsp;€ sont des taxes.</p>
      </>
    );
    case 'placements': return (
      <>
      <p className="sim__aide">Laisse vide ce que tu n’as pas. Montants avant prélèvements.</p>
      <div className="sim__grille">
        <Champ label="Dividendes et intérêts" unite="€ / an" value={r.dividendes} onChange={(v) => set({ dividendes: v })} />
        <Champ label="Gains retirés d’un PEA de plus de 5 ans" unite="€ / an" value={r.pea} onChange={(v) => set({ pea: v })} />
        <Champ label="Gains retirés d’une assurance-vie (rachats)" unite="€ / an" value={r.assuranceVie} onChange={(v) => set({ assuranceVie: v })} aide="Seulement la part de gains, pas le capital récupéré." />
        <Champ label="Loyers d’une location vide" unite="€ / an" value={r.loyers} onChange={(v) => set({ loyers: v })} />
      </div>
      {(r.assuranceVie ?? 0) > 0 && (
        <div className="sim__av">
          <label className="sim-champ__label" htmlFor="sim-av-anc">Ancienneté de ton contrat d’assurance-vie</label>
          <select id="sim-av-anc" className="ui-select" value={r.avAnciennete ?? 'plus8'} onChange={(e) => set({ avAnciennete: e.target.value as 'plus8' | 'moins8' })}>
            <option value="plus8">8 ans ou plus</option>
            <option value="moins8">Moins de 8 ans</option>
          </select>
          <label className="ui-check"><input type="checkbox" checked={!!r.avGros} onChange={(e) => set({ avGros: e.target.checked })} /><span>Mes primes versées (tous contrats) dépassent 150 000 €</span></label>
          <p className="sim__aide">Prélèvements sociaux de 17,2 % (la hausse 2026 à 18,6 % ne concerne pas l’assurance-vie), puis impôt forfaitaire : 12,8 % avant 8 ans ; après 8 ans, abattement de 4 600 € (9 200 € en couple) puis 7,5 %, ou 12,8 % au-delà de 150 000 € de primes (simplifié).</p>
        </div>
      )}
      </>
    );
    case 'assurances': return (
      <div className="sim__grille">
        <Champ label="Assurance auto" unite="€ / an" value={r.assAuto} onChange={(v) => set({ assAuto: v })} aide="Pas de TVA, mais une taxe de 18 à 33 %." />
        <Champ label="Assurance habitation" unite="€ / an" value={r.assHab} onChange={(v) => set({ assHab: v })} aide="Taxe d’au moins 9 % (jusqu’à 30 % sur la part incendie)." />
        <Champ label="Complémentaire santé (mutuelle)" unite="€ / an" value={r.assSante} onChange={(v) => set({ assSante: v })} aide="Taxe de 13,27 % pour un contrat responsable." />
      </div>
    );
    case 'impot': return (
      <>
        <Champ label="Impôt sur le revenu de ton avis d’impôt" unite="€ / an" value={r.impot} onChange={(v) => set({ impot: v })} placeholder="laisse vide pour l’estimation" aide="Ligne « impôt sur le revenu net ». Il remplace notre estimation." attr="data-sim-impot" />
      </>
    );
  }
}

/* ---------- Fin du questionnaire ---------- */
/** Sous le ticket final : aides reçues, modifier, partager le lien. Le ticket, lui, porte le total et le bouton Partager. */
export function Fin({ argent, onModifier }: { argent: MonArgent; onModifier: () => void }) {
  const { res, reponses: r, set, mode } = argent;
  const [copie, setCopie] = useState(false);
  const aides = (r.aides ?? 0) * 12;
  useEffect(() => { trackUneFois('simulateur-resultat', 'simulator_result_viewed', proprietesResultat(r, argent.impot)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lien = () => `${window.location.origin}${BASE}${mode === 'simple' ? 'mon-argent/' : 'mon-argent/detaille/'}?${versParams(r)}`;
  return (
    <div className="sim__fin">
      <details className="sim__aides">
        <summary>Tu touches des aides (prime d’activité, APL, allocations familiales)&nbsp;?</summary>
        <Champ label="Aides reçues, par mois" unite="€ / mois" value={r.aides} onChange={(v) => set({ aides: v })} placeholder="0" aide="Elles ne changent pas ce que tu paies : on affiche le solde à part." />
        <p className="sim__solde tnum">{aides > 0 ? <>Solde : {eur(res.totalToi)} payés − {eur(aides)} reçus = <strong>{eur(res.totalToi - aides)}</strong> par an.</> : '\u00a0'}</p>
      </details>
      <div className="sim__actions">
        <a className="ui-btn ui-btn--primary" href="#missions" data-sim-voir>Où va ton impôt</a>
        <button type="button" className="ui-btn ui-btn--secondary" onClick={() => { track('simulator_edited'); onModifier(); }} data-sim-modifier>Modifier mes réponses</button>
        {mode === 'simple' && <a className="ui-btn ui-btn--ghost" href={`${BASE}mon-argent/detaille/`} data-sim-affiner onClick={() => suivreCta('sim_affiner_detaille')}>Affiner en mode détaillé</a>}
      </div>
      <div className="sim__partage">
        <button type="button" className="ui-linkbtn" data-sim-lien onClick={() => {
          suivrePartage('copy_link');
          navigator.clipboard?.writeText(lien()).then(() => { setCopie(true); window.setTimeout(() => setCopie(false), 2500); }).catch(() => {});
        }}>Copier le lien de mon résultat</button>
        <button type="button" className="ui-linkbtn" onClick={() => window.print()}>Imprimer ou enregistrer en PDF</button>
        <button type="button" className="ui-linkbtn" onClick={() => { track('simulator_cleared'); argent.effacer(); onModifier(); }} data-sim-effacer>Tout effacer</button>
        <span role="status" className="sim__copie">{copie ? 'Lien copié. Il contient tes réponses, rien d’autre.' : '\u00a0'}</span>
      </div>
      <p className="sim__aide">Pas comptés : l’impôt sur les sociétés (IS), la cotisation foncière des entreprises (CFE), l’IFI, les droits de succession et de mutation, les cotisations des indépendants hors micro-entreprise, les réductions et crédits d’impôt. <a href={`${BASE}ticket-de-la-france/#prelevements`}>Voir tous les prélèvements obligatoires</a> · <a href={`${BASE}methode/`}>Méthode</a></p>
    </div>
  );
}

/* ---------- Ticket ---------- */
type Rangee = { cle: string; groupe: Ligne['groupe']; ids: string[]; label: string };

function rangees(argent: MonArgent): Rangee[] {
  const st = argent.mode === 'simple' ? 'salarie' : statutDe(argent.reponses);
  const det = argent.mode === 'detaille';
  const cot = st === 'fonctionnaire' ? 'Retraite (fonctionnaire)' : st === 'ae' ? 'Cotisations sociales' : 'Cotisations salariales';
  const R: Rangee[] = [{ cle: 'cot', groupe: 'travail', ids: ['cot_sal', 'cot_pension', 'cot_ae'], label: cot }];
  R.push({ cle: 'csg', groupe: 'travail', ids: ['csg'], label: 'CSG et CRDS' },
    { cle: 'ir', groupe: 'travail', ids: ['ir', 'vl'], label: 'Impôt sur le revenu' },
    { cle: 'tva', groupe: 'conso', ids: ['tva'], label: 'TVA' },
    { cle: 'acc_carb', groupe: 'conso', ids: ['acc_carb'], label: 'Taxe sur le carburant' },
    { cle: 'acc_energie', groupe: 'conso', ids: ['acc_energie'], label: 'Taxe électricité et gaz' },
    { cle: 'acc_tabac', groupe: 'conso', ids: ['acc_tabac'], label: 'Taxe sur le tabac' },
  );
  if (det) R.push({ cle: 'tsca', groupe: 'conso', ids: ['tsca'], label: 'Taxe sur les assurances' });
  R.push({ cle: 'tf', groupe: 'patrimoine', ids: ['tf'], label: 'Taxe foncière' });
  if (det) R.push(
    { cle: 'th', groupe: 'patrimoine', ids: ['th'], label: 'Taxe d’habitation secondaire' },
    { cle: 'foncier', groupe: 'patrimoine', ids: ['foncier'], label: 'Impôt sur tes loyers' },
    { cle: 'placements', groupe: 'patrimoine', ids: ['placements'], label: 'Prélèvements placements' },
  );
  R.push({ cle: 'employeur', groupe: 'employeur', ids: ['employeur', 'employeur_fp'], label: st === 'fonctionnaire' ? 'Retraite payée par l’État' : 'Cotisations patronales' });
  return R;
}

/** Ligne affichée quand sa question principale a été vue (ou n'existe pas dans ce mode). */
function visible(l: Pick<Ligne, 'depend'>, argent: MonArgent): boolean {
  return l.depend.length === 0 || argent.resolution.vues.has(l.depend[0]);
}

const GROUPES: { g: Ligne['groupe']; titre: string }[] = [
  { g: 'travail', titre: 'Sur ton travail' },
  { g: 'conso', titre: 'Dans tes achats' },
  { g: 'patrimoine', titre: 'Sur ton patrimoine' },
  { g: 'employeur', titre: 'Ton employeur verse aussi' },
];

export function TicketComplet({ argent, sim }: { argent: MonArgent; sim: Simulateur | null }) {
  const { res, resolution } = argent;
  const R = rangees(argent);
  const tous = argent.mode === 'simple' ? questions('simple') : questions('detaille');
  const fini = tous.every((q) => estVue(q, argent.reponses));
  const lignesDe = (rg: Rangee) => res.lignes.filter((l) => rg.ids.includes(l.id));
  const montrer = (rg: Rangee) => { const ls = lignesDe(rg); return ls.length > 0 && ls.every((l) => visible(l, argent)); };
  const estime = (rg: Rangee) => lignesDe(rg).some((l) => l.modele || l.depend.some((d) => resolution.estimes.has(d)));
  const somme = (rg: Rangee) => lignesDe(rg).reduce((a, l) => a + l.montant, 0);
  const total = R.filter((rg) => rg.groupe !== 'employeur' && montrer(rg)).reduce((a, rg) => a + somme(rg), 0);
  const commence = R.some(montrer);
  const psr = europe.psr_ue.lfi_2026_meur * 1e6;
  const partUE = sim && argent.impot != null ? argent.impot * psr / (totalNet(sim) + psr) : null;
  return (
    <div className={commence ? 'tk' : 'tk tk--vide'}>
    <Metrics title="Ton ticket" sub="Tout ce que tu paies en un an, estimation 2026" source="Sources : budget 2026, impots.gouv, Urssaf, Insee. Estimation."
      lien={() => `${window.location.origin}${BASE}${argent.mode === 'simple' ? 'mon-argent/' : 'mon-argent/detaille/'}?${versParams(argent.reponses)}`}>
      <MetricPrimary label={fini ? 'Ce que tu paies par an' : 'Pour l’instant, par an'} value={commence ? Math.round(total) : 0} unit="€"
        hint={commence ? `soit ${eur(total / 12)} par mois. ≈ : moyenne nationale ou estimation.` : 'Réponds aux questions : le ticket se remplit.'} />
      {GROUPES.map(({ g, titre }) => {
        const rs = R.filter((rg) => rg.groupe === g);
        if (!rs.length) return null;
        return (
          <div key={g} className={`tk-groupe tk-groupe--${g}`}>
            <p className="tk-groupe__titre">{titre}</p>
            {rs.map((rg) => {
              const l = lignesDe(rg)[0];
              const on = montrer(rg);
              const m = somme(rg);
              const aeSeul = argent.mode === 'detaille' && argent.reponses.statut === 'ae' && argent.reponses.situation !== 'couple';
              // Micro-entrepreneur seul : pas d'employeur ; CSG et CRDS comprises dans le taux de cotisations.
              const sansObjet = aeSeul && (rg.cle === 'employeur' ? 'aucun' : rg.cle === 'csg' ? 'comprises' : null);
              return (
                <div key={rg.cle} className="tk-ligne" data-tk={rg.cle}>
                  <span className="tk-ligne__label">
                    {l ? <Bulle contenu={<>{l.detail} <span className="tk-src">Source : <a href={l.sourceUrl} target="_blank" rel="noreferrer">{l.source}</a></span></>}>{rg.label}</Bulle> : rg.label}
                  </span>
                  <span className="tk-ligne__dots" aria-hidden="true" />
                  <span className="tk-ligne__val tnum">
                    {sansObjet ? sansObjet : on ? <>{estime(rg) && m > 0 && <span className="tk-approx" aria-label="environ">≈</span>}{eur(m)}</> : <span className="tk-attente" aria-label="pas encore calculé">···</span>}
                  </span>
                  {rg.cle === 'ir' && (
                    <span className="tk-ligne__dont tnum">
                      <Bulle contenu={<>La France verse 28,4&nbsp;Md€ au budget de l’Union européenne en 2026, prélevés sur les recettes de l’État avant ses dépenses. Part rapportée à ton impôt sur le revenu. <span className="tk-src">Source : <a href={europe.meta.source_url} target="_blank" rel="noreferrer">Jaune budgétaire 2027</a> ; <a href={`${BASE}europe/`}>page Europe</a></span></>}>dont pour l’Union européenne</Bulle>
                      {' '}{on && partUE != null ? (partUE > 0 ? `≈ ${eur(partUE)}` : '0 €') : '···'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </Metrics>
    </div>
  );
}

