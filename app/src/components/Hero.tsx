import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AideApp, Marches, PrixUnitaires, Sujet } from '../lib/types';
import { EASE_OUT, Metric, Metrics } from '../ui';

type Props = { sujet: Sujet; aide: AideApp | null; marches: Marches | null; prix: PrixUnitaires | null };

const COPY: Record<Sujet, { eyebrow: string; title: [string, string]; lead: string }> = {
  aide: {
    eyebrow: 'Aide publique au développement · 2024',
    title: ['Où va l’aide française ', 'à l’étranger ?'],
    lead: 'Versements nets de la France par zone, pays et organisation, d’après l’OCDE. Unités : millions de dollars US courants. L’aide militaire à l’Ukraine est hors APD et présentée à part.',
  },
  marches: {
    eyebrow: 'Commande publique · offre unique',
    title: ['Qui achète sans ', 'vraie concurrence ?'],
    lead: 'Part des marchés publics n’ayant reçu qu’une seule offre, par acheteur, d’après les données essentielles (DECP). Un taux élevé n’est pas une preuve d’irrégularité.',
  },
  prix: {
    eyebrow: 'Prix unitaires · premier relevé',
    title: ['Combien coûte ', 'une chaise d’école ?'],
    lead: 'Prix unitaires de mobilier lus dans des pièces de marchés publics. Échantillon minuscule : chaque ligne renvoie à sa source.',
  },
};

export function Hero({ sujet, aide, marches, prix }: Props) {
  const reduce = useReducedMotion();
  const c = COPY[sujet];
  const fade = reduce
    ? {}
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.45, ease: EASE_OUT } };
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={sujet} {...fade}>
        <span className="ui-eyebrow">{c.eyebrow}</span>
        <h1 aria-label={c.title.join('')}>
          <Words text={c.title[0]} reduce={!!reduce} />
          <em><Words text={c.title[1]} reduce={!!reduce} offset={c.title[0].split(' ').length} /></em>
        </h1>
        <p className="ui-hero__lead">{c.lead}</p>
        <div className="ui-hero__metrics">
          <HeroMetrics sujet={sujet} aide={aide} marches={marches} prix={prix} />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/** Titre révélé mot par mot (masqué aux lecteurs d'écran : le h1 porte aria-label). */
function Words({ text, reduce, offset = 0 }: { text: string; reduce: boolean; offset?: number }) {
  const words = text.split(/(?<= )/);
  if (reduce) return <span aria-hidden="true">{text}</span>;
  return (
    <span aria-hidden="true">
      {words.map((w, i) => (
        <motion.span
          key={i}
          className="w"
          initial={{ opacity: 0, y: '0.4em', filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.6, delay: 0.05 + (offset + i) * 0.07, ease: EASE_OUT }}
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}

function HeroMetrics({ sujet, aide, marches, prix }: Props) {
  if (sujet === 'aide' && aide) {
    const afr = aide.packs.afrique.lignes.find((l) => l.code === 'F')?.net_2024 ?? null;
    const multi = aide.multilaterales?.reduce((a, m) => a + (m.net_2024 || 0), 0) ?? null;
    const ukr = aide.pays.find((p) => p.code === 'UKR')?.net_2024 ?? null;
    const pse = aide.pays.find((p) => p.code === 'PSE')?.net_2024 ?? null;
    return (
      <Metrics>
        <Metric label="Organisations multilatérales" value={multi} unit="M USD" hint="Banque mondiale, ONU, UE… (somme des contributions nettes)" color="var(--chart-5)" />
        <Metric label="Afrique (agrégat OCDE)" value={afr} unit="M USD" hint="APD nette bilatérale 2024" color="var(--chart-1)" delay={0.06} />
        <Metric label="Ukraine (APD nette)" value={ukr} unit="M USD" hint="Hors aide militaire" color="var(--chart-4)" delay={0.12} />
        <Metric label="Territoires palestiniens" value={pse} unit="M USD" hint="Israël : aucune ligne APD" color="var(--chart-3)" delay={0.18} />
      </Metrics>
    );
  }
  if (sujet === 'marches' && marches) {
    const r = marches.reference;
    return (
      <Metrics>
        <Metric label="Marchés à offre unique" value={r.taux_national_pct} decimals={1} unit="%" hint={`National ${marches.meta.annee}, à nombre d’offres connu`} color="var(--c-accent)" />
        <Metric label="Hors marchés sans concurrence" value={r.taux_national_hors_spmc_pct} decimals={1} unit="%" hint="Sans les marchés passés sans mise en concurrence" color="var(--chart-1)" delay={0.06} />
        {r.taux_robuste_national_pct != null && <Metric label="Indicateur robuste" value={r.taux_robuste_national_pct} decimals={1} unit="%" hint="≥ 40 000 €, hors accords-cadres et centrales" color="var(--chart-3)" delay={0.12} />}
        <Metric label="Acheteurs analysés" value={marches.acheteurs.length} hint="Avec au moins 50 marchés à nombre d’offres connu" color="var(--chart-5)" delay={0.18} />
      </Metrics>
    );
  }
  if (sujet === 'prix' && prix) {
    const acheteurs = new Set(prix.lignes.map((l) => l.acheteur)).size;
    const chaises = prix.lignes.filter((l) => l.categorie === 'chaise').map((l) => l.prix_ht);
    return (
      <Metrics>
        <Metric label="Lignes de prix relevées" value={prix.lignes.length} hint="Chaque ligne cite sa pièce source" color="var(--chart-1)" />
        <Metric label="Acheteurs" value={acheteurs} hint="Échantillon non représentatif" color="var(--chart-4)" delay={0.06} />
        {chaises.length > 0 && <Metric label="Chaise : prix le plus bas relevé" value={Math.min(...chaises)} decimals={2} unit="€ HT" color="var(--chart-3)" delay={0.12} />}
        {chaises.length > 0 && <Metric label="Chaise : prix le plus haut relevé" value={Math.max(...chaises)} decimals={2} unit="€ HT" color="var(--c-accent)" delay={0.18} />}
      </Metrics>
    );
  }
  return (
    <div className="ui-metrics" aria-busy="true">
      {[0, 1, 2, 3].map((i) => <div key={i} className="ui-skeleton" style={{ height: 118 }} />)}
    </div>
  );
}
