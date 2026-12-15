// Page des députés européens élus en France. Chiffres : src/data/eurodeputes.json (data/eurodeputes/build_eurodeputes.py).
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { href } from '../App';
import { casseLisible, frNum } from '../lib/format';
import { dateFr } from '../lib/deputes';
import { hemicycleEuro, nomElu, placerEuro, type Elu, type GroupeEuro } from '../lib/eurodeputes';
import { Callout, Metrics, TableWrap, Terme } from '../ui';
import { Ligne } from './Recap';
import data from '../data/eurodeputes.json';

const NB = '\u00a0';
const ELUS = data.elus as Elu[];
const GROUPES = data.groupes as GroupeEuro[];
const ACTIFS = ELUS.filter((e) => e.actif);
const SIEGES = hemicycleEuro(data.meta.sieges);
const PLACES = placerEuro(ELUS, GROUPES, data.meta.sieges);
const R = data.remuneration;
const eur = (n: number | null, d = 2) => (n == null ? '—' : `${frNum(n, d)}${NB}€`);

function Hemicycle({ sel, onSel, filtre }: { sel: string | null; onSel: (id: string) => void; filtre: string | null }) {
  const [actif, setActif] = useState(0);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const aller = (i: number) => {
    const k = Math.max(0, Math.min(PLACES.length - 1, i));
    setActif(k);
    refs.current[k]?.focus();
  };
  const touche = (e: KeyboardEvent, i: number, elu: Elu | null) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); aller(i + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); aller(i - 1); }
    else if ((e.key === 'Enter' || e.key === ' ') && elu) { e.preventDefault(); onSel(elu.id); }
  };
  return (
    <svg className="dp-hemi" viewBox="0 0 640 340" role="group" aria-label="Hémicycle des sièges français au Parlement européen" preserveAspectRatio="xMidYMid meet">
      {SIEGES.sieges.map((s, i) => {
        const elu = PLACES[i];
        const dim = !!filtre && (!elu || elu.groupe !== filtre);
        const choisi = !!elu && elu.id === sel;
        const couleur = elu ? GROUPES.find((g) => g.code === elu.groupe)?.couleur : undefined;
        return (
          <g key={elu?.id ?? `vide-${i}`} ref={(el) => { refs.current[i] = el; }} className="dp-siege" data-dim={dim || undefined} data-sel={choisi || undefined} data-vide={!elu || undefined}
            tabIndex={i === actif ? 0 : -1} role="button" aria-disabled={elu ? undefined : true}
            aria-label={elu ? `${nomElu(elu)}, ${elu.groupe}` : 'Siège sans titulaire dans l’API du Parlement'}
            onClick={() => { setActif(i); if (elu) onSel(elu.id); }} onKeyDown={(e) => touche(e, i, elu)} onFocus={() => setActif(i)}>
            <circle cx={s.x} cy={s.y} r={choisi ? s.r * 1.45 : s.r} fill={elu ? couleur : 'none'} />
            <title>{elu ? `${nomElu(elu)} (${elu.groupe})` : 'Siège sans titulaire'}</title>
          </g>
        );
      })}
    </svg>
  );
}

function Fiche({ e }: { e: Elu | null }) {
  if (!e) return <div className="dp-fiche dp-fiche--vide"><p>Choisis un élu sur l’hémicycle ou dans la liste.</p></div>;
  return (
    <article className="dp-fiche">
      <h3 className="dp-fiche__titre">{e.photo ? <img className="ep-photo" src={e.photo} alt="" width={72} height={96} /> : null}{nomElu(e)}</h3>
      <p className="dp-fiche__sous">{e.groupe_nom}{e.parti ? ` · ${casseLisible(e.parti)}` : ''}</p>
      <p className="dp-fiche__fait">Mandat du {dateFr(e.debut)}{e.fin ? ` au ${dateFr(e.fin)}` : ', en cours'}.</p>
      {e.fonctions.length > 0 && <p className="dp-fiche__fait">{e.fonctions.join(' ; ')}.</p>}
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Votes par appel nominal</p>
        <p className="dp-fiche__fait">{frNum(e.votes.exprimes, 0)} exprimés sur {frNum(e.votes.tenus, 0)} pendant le mandat ({e.votes.part == null ? '—' : `${frNum(e.votes.part, 1)} %`}). Pour {frNum(e.votes.pour, 0)}, contre {frNum(e.votes.contre, 0)}, abstention {frNum(e.votes.abstention, 0)}.</p>
        <p className="dp-fiche__petit">Coût par vote : {eur(e.cout_par_vote)}. Somme du salaire brut mensuel en vigueur chaque mois du mandat ÷ votes nominaux auxquels l’élu a participé.</p>
        <p className="dp-fiche__petit">Ce chiffre ne compte que les votes en séance ; le travail en commission et en circonscription n’y figure pas.</p>
      </div>
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Présence en plénière</p>
        <p className="dp-fiche__fait">{frNum(e.presence.presents, 0)} jours présents sur {frNum(e.presence.jours, 0)} jours de séance ({e.presence.part == null ? '—' : `${frNum(e.presence.part, 0)} %`}), dont {frNum(e.presence.presents_registre, 0)} inscrits présents au registre du Parlement. {frNum(e.presence.excuses, 0)} jours excusés au registre.</p>
        <p className="dp-fiche__petit">Présence en commission : {data.meta.presence_commission}. Elle n’est pas estimée.</p>
      </div>
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Activité</p>
        <p className="dp-fiche__fait">{e.discours == null ? 'Interventions en plénière : non lues.' : `${frNum(e.discours, 0)} interventions en débat plénier.`}</p>
        <p className="dp-fiche__petit">{data.meta.questions} {data.meta.rapports} {data.meta.amendements}</p>
        <p className="dp-fiche__petit">Le volume d’activité ne mesure pas la qualité du travail.</p>
        {e.commissions.length > 0 && <p className="dp-fiche__petit">Commissions : {e.commissions.join(' ; ')}.</p>}
        {e.delegations.length > 0 && <p className="dp-fiche__petit">Délégations : {e.delegations.join(' ; ')}.</p>}
      </div>
      <div className="dp-fiche__bloc">
        <p className="dp-fiche__h">Déclarations</p>
        {e.declarations.length === 0 ? <p className="dp-fiche__petit">Aucune déclaration de conflit d’intérêts dans l’open data pour cet identifiant. La déclaration d’intérêts privés annuelle n’est pas dans ce flux.</p> : (
          <ul className="dp-liste-faits">
            {e.declarations.map((d) => (
              <li key={`${d.date}-${d.url}`}>{d.date ? dateFr(d.date) : 'Date non lue'} — {d.url ? <a href={d.url} target="_blank" rel="noreferrer">{d.titre || 'Déclaration'}</a> : (d.titre || 'Déclaration')}</li>
            ))}
          </ul>
        )}
        <p className="dp-fiche__h">HATVP</p>
        {e.hatvp.length === 0 ? <p className="dp-fiche__petit">Aucune ligne de liste.csv dont le type de mandat contient « Europe » et dont le nom correspond exactement.</p> : (
          <ul className="dp-liste-faits">
            {e.hatvp.map((h, i) => <li key={`${h.annee}-${i}`}>{h.annee || 'année non lue'} — {casseLisible(h.type || '')}{h.url ? <> · <a href={h.url} target="_blank" rel="noreferrer">dossier</a></> : null}</li>)}
          </ul>
        )}
      </div>
    </article>
  );
}

export function Eurodeputes() {
  const [sel, setSel] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');
  const choisi = useMemo(() => ELUS.find((e) => e.id === sel) ?? null, [sel]);
  const liste = useMemo(() => {
    const nom = (a: Elu, b: Elu) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr');
    return ACTIFS.filter((e) => !filtre || e.groupe === filtre).filter((e) => {
      const q = recherche.trim().toLowerCase();
      return !q || `${e.prenom} ${e.nom}`.toLowerCase().includes(q);
    }).sort(nom);
  }, [filtre, recherche]);
  const clos = ELUS.filter((e) => !e.actif).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return (
    <>
      <section className="ui-hero ui-accueil__hero">
        <div className="ui-container">
          <p className="ui-hero__meta">Parlement européen · élus en France</p>
          <h1>Combien touche un eurodéputé{NB}?</h1>
        </div>
      </section>
      <div className="ui-container dp">
        <div className="dp-haut">
          <div className="dp-intro-bloc">
            <h2>Comment lire ce ticket{NB}?</h2>
            <p className="dp-intro">La décision du Conseil européen fixe {frNum(data.meta.sieges, 0)} sièges pour la France. L’API du Parlement en compte {frNum(data.meta.en_fonction, 0)} en fonction au {dateFr(data.meta.genere)}. {phraseSiegesSansTitulaire(data.meta.sans_titulaire)}</p>
            <p className="dp-intro">Le salaire est le même pour tous. À côté, des moyens servent à travailler : frais généraux, indemnité de présence, voyages, enveloppe pour les assistants. Cette enveloppe est payée par le Parlement. Ce n’est pas un revenu.</p>
            <p className="dp-intro">La contribution de la France au budget de l’Union est sur la <a href={href('/europe/')}>page Europe</a>. Elle n’est pas recalculée ici. Les députés nationaux sont sur la page <a href={href('/deputes/')}>Ce que coûte un député</a>.</p>
          </div>
          <div className="dp-ticket">
            <Metrics title="Ce que touche un eurodéputé" sub="Montants relus dans les actes, identiques pour tous" source="Statut des députés, mesures d’application et barème des fonctionnaires, relus pour ce ticket." lien={() => `${window.location.origin}${href('/eurodeputes/')}`}>
              <div className="tk-groupe">
                <p className="tk-groupe__titre">1. Sa rémunération</p>
                <Ligne label="Salaire brut par mois" valeur={eur(R.brut_mensuel)} sous={<>{frNum(R.taux_juge, 1)} % du traitement de base d’un juge de la Cour de justice. Le juge touche {frNum(R.coefficient_juge, 1)} % du grade 16, échelon 3 ({eur(R.ad16_echelon3)}).</>} fort />
                <Ligne label="Net après impôt européen et cotisations sociales, par mois" valeur={eur(R.net_mensuel)} sous={<>Montant publié par le Parlement européen pour {R.net_annee}, sur sa page <a href={R.net_source} target="_blank" rel="noreferrer">Règles applicables aux députés</a>. L’impôt de l’État d’élection peut s’y ajouter.</>} />
                <Ligne label="Impôt français" valeur="pouvoir de l’État" sous={data.meta.impot_france} />
                <Ligne label="Député national, brut par mois" valeur={eur(R.depute_national_brut_mensuel)} sous="Fiche de synthèse de l’Assemblée nationale, déjà utilisée sur la page des députés. Les deux montants ne se comparent pas terme à terme : l’un est un salaire européen, l’autre une indemnité nationale." />
              </div>
              <div className="tk-groupe">
                <p className="tk-groupe__titre">2. De quoi il dispose pour travailler</p>
                <Ligne label="Frais généraux, par mois" valeur={eur(R.frais_generaux_mensuel, 0)} sous="Forfait versé au député, sans justificatif obligatoire. Il peut choisir de documenter l’usage et de le publier." />
                <Ligne label={<><Terme t="indemnité journalière">Indemnité journalière</Terme></>} valeur={eur(R.indemnite_journaliere, 0)} sous={`Depuis le ${dateFr(R.indemnite_journaliere_depuis)}. Par jour de présence sur le territoire de l’Union. Réduite de moitié le jour où il manque plus de la moitié des appels nominaux, hors ordre du jour.`} />
                <Ligne label="Voyages" valeur="plafonds" sous={<>{frNum(R.voyages_allers_retours, 0)} allers-retours dans l’État d’élection, et {frNum(R.voyages_km, 0)} km en voiture, par an. Ce sont des plafonds de remboursement, pas des sommes versées d’office.</>} />
                <Ligne label="Assistants, plafond par mois" valeur={eur(R.assistants_plafond_mensuel, 0)} sous={`Depuis le ${dateFr(R.assistants_depuis)}. Le Parlement paie des dépenses engagées. Ce plafond ne s’ajoute pas au salaire.`} />
              </div>
              <div className="tk-groupe">
                <p className="tk-groupe__titre">3. Après le mandat</p>
                <Ligne label="Indemnité de fin de mandat" valeur={`${frNum(R.fin_mandat_min_mois, 0)} à ${frNum(R.fin_mandat_max_mois, 0)} mois`} sous={`Un mois de salaire par année de mandat, au minimum ${frNum(R.fin_mandat_min_mois, 0)} mois, au maximum ${frNum(R.fin_mandat_max_mois, 0)} mois. Elle s’arrête si la personne siège dans un autre parlement ou prend un office public.`} />
                <Ligne label="Pension de vieillesse" valeur={`${frNum(R.pension_taux_annee, 1)} % par an`} sous={`Du salaire, par année complète de mandat, plafond ${frNum(R.pension_plafond, 0)} %, à partir de ${frNum(R.pension_age, 0)} ans. Le montant en euros dépend du nombre d’années.`} />
              </div>
            </Metrics>
          </div>
        </div>

        <section className="dp-section" aria-labelledby="ep-groupes">
          <h2 id="ep-groupes">Combien sont-ils, et dans quels groupes{NB}?</h2>
          <p className="dp-intro">Un <Terme t="groupe politique européen">groupe européen</Terme> n’est pas le parti national. Les effectifs ci-dessous sont les élus en fonction. L’ordre du tableau est celui de l’hémicycle, une convention de lecture, pas un classement.</p>
          <TableWrap label="Élus en fonction par groupe">
            <table className="ui-table dp-table">
              <caption>Au {dateFr(data.meta.genere)}</caption>
              <thead><tr><th scope="col">Groupe</th><th scope="col" className="num">Élus</th><th scope="col" className="num">Part</th></tr></thead>
              <tbody>
                {GROUPES.map((g) => (
                  <tr key={g.code}><th scope="row"><span className="dp-puce" style={{ background: g.couleur }} aria-hidden="true" /> {g.nom}</th><td className="num tnum">{g.n}</td><td className="num tnum">{g.part == null ? '—' : `${frNum(g.part, 1)} %`}</td></tr>
                ))}
                <tr className="dp-table__total"><th scope="row">En fonction</th><td className="num tnum">{data.meta.en_fonction}</td><td className="num tnum">{frNum(GROUPES.reduce((s, g) => s + (g.part ?? 0), 0), 1)} %</td></tr>
              </tbody>
            </table>
          </TableWrap>
        </section>

        <section className="dp-section" aria-labelledby="ep-hemi">
          <h2 id="ep-hemi">Où siègent-ils{NB}?</h2>
          <p className="dp-intro">Chaque point est un siège français. Un point creux est un siège de la décision sans titulaire dans l’API ce jour-là. Les élus sont rangés par groupe, et dans chaque groupe par ordre alphabétique.</p>
          <div className="dp-legende" role="group" aria-label="Filtrer par groupe">
            {GROUPES.map((g) => (
              <button key={g.code} type="button" className="dp-chip" aria-pressed={filtre === g.code} onClick={() => setFiltre(filtre === g.code ? null : g.code)}>
                <span className="dp-puce" style={{ background: g.couleur }} aria-hidden="true" />
                <span className="dp-chip__code">{g.code}</span><span className="dp-chip__n tnum">{g.n}</span>
              </button>
            ))}
          </div>
          <Hemicycle sel={sel} onSel={setSel} filtre={filtre} />
          <Fiche key={choisi?.id ?? 'vide'} e={choisi} />
          {clos.length > 0 && (
            <div>
              <h3>Mandats terminés pendant cette législature</h3>
              <ul className="dp-liste-faits">
                {clos.map((e) => (
                  <li key={e.id}><button type="button" className="dp-lien" onClick={() => setSel(e.id)}>{nomElu(e)}</button> — fin le {e.fin ? dateFr(e.fin) : 'date non lue'}.</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="dp-section" aria-labelledby="ep-liste">
          <h2 id="ep-liste">Tous les élus en fonction</h2>
          <p className="dp-intro">Ordre alphabétique. Filtrer par groupe ne crée pas un classement.</p>
          <label className="dp-recherche">
            <span>Chercher un élu</span>
            <input type="search" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} placeholder="Nom ou prénom" autoComplete="off" />
          </label>
          <TableWrap label="Liste alphabétique">
            <table className="ui-table dp-table">
              <thead><tr><th scope="col">Nom</th><th scope="col">Groupe</th><th scope="col" className="num"><Terme t="appel nominal">Appels nominaux</Terme></th><th scope="col" className="num">Présence</th></tr></thead>
              <tbody>
                {liste.map((e) => (
                  <tr key={e.id}>
                    <th scope="row"><button type="button" className="dp-lien" onClick={() => setSel(e.id)}>{nomElu(e)}</button></th>
                    <td>{e.groupe}</td>
                    <td className="num tnum">{e.votes.part == null ? '—' : `${frNum(e.votes.part, 0)} %`}</td>
                    <td className="num tnum">{e.presence.part == null ? '—' : `${frNum(e.presence.part, 0)} %`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <p className="dp-petit">Votes nominaux du {data.meta.votes_premier ? dateFr(data.meta.votes_premier) : '—'} au {data.meta.votes_dernier ? dateFr(data.meta.votes_dernier) : '—'}, {frNum(data.meta.votes_jours, 0)} jours de séance. Les corrections et intentions de vote ne sont pas comptées : elles ne changent pas le résultat. Les votes sur l’ordre du jour de la séance ({frNum(data.meta.votes_ordre_du_jour_exclus, 0)}) ne sont pas comptés. Registre de présence : {frNum(data.meta.presence_jours, 0)} jours.</p>
          <p className="dp-petit">Présence = jours inscrits au registre du Parlement ou avec au moins un vote nominal. Les présidents de groupe ne figurent pas au registre.</p>
        </section>

        <section className="dp-section" aria-labelledby="ep-regime">
          <h2 id="ep-regime">Que disent les règles{NB}?</h2>
          <Callout tone="info">
            <p>Les frais généraux sont un forfait. Le député en est seul responsable. Publier les justificatifs est un choix, pas une obligation.</p>
            <p>L’enveloppe assistants n’est pas versée au député. Le Parlement paie des dépenses liées au mandat.</p>
            <p>Aucune personne n’est nommée ici pour une décision de justice, une sanction du Parlement ou une décision de la HATVP : aucune décision de ce type n’a été ouverte dans les sources de cette page. Une <Terme t="immunité">immunité</Terme> levée ou un rapport de l’<Terme t="OLAF">OLAF</Terme> n’y figurerait qu’avec la décision elle-même.</p>
          </Callout>
          <p className="dp-petit">Fiabilité des montants en euros : {R.fiabilite_montants}. Ils sont relus dans les actes de l’Office des publications (statut, décision du Conseil européen sur les sièges, mesures d’application et leurs modifications, barème des fonctionnaires). Le texte consolidé d’EUR-Lex, qui se dit sans effet juridique, n’est pas la source affichée.</p>
        </section>
      </div>
    </>
  );
}

function phraseSiegesSansTitulaire(n: number): string {
  if (n === 0) return 'Tous les sièges ont un titulaire.'
  if (n === 1) return 'Un siège n’a pas de titulaire dans cette API.'
  return `${frNum(n, 0)} sièges n’ont pas de titulaire dans cette API.`
}
