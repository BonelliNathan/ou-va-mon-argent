import { useMemo, useState } from 'react';
import type { AideApp, Drill } from '../lib/types';
import { frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';
import { verse } from '../lib/aidePays';
import { useJson } from '../lib/data';
import { usdVersEurParHabitant, type Simulateur } from '../lib/budget';
import { LIGNES_VISIBLES, libelleAutres, texteParHabitant, topEtAutres } from '../lib/topEtAutres';
import { tipMulti, tipPays, tipRegion } from '../lib/explicationsAide';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Callout, Card, ChartFrame, Sheet, Terme } from '../ui';
import { Barres, COULEURS, graduations } from '../ui/Barres';


const NB = '\u00a0';

type Props = { data: AideApp };

/** `drill` absent : ligne sans zoom (regroupement « Autres »). */
type Row = { key: string; label: string; value: number; tip: string; drill?: Drill };
/** Estimations hors aide au développement : une autre unité, donc écrites sous le graphique, sans barre. */
type AutreUnite = { key: string; label: string; shown: string };
const CLE_AUTRES = 'autres';

/** Garde les plus grosses lignes et regroupe le reste dans une ligne « Autres » (lignes additives : montants par pays ou organisation). */
function regrouperAutres(rows: Row[], intitule: string, nom: string): Row[] {
  const { principales, autres, sommeAutres } = topEtAutres(rows, LIGNES_VISIBLES, (r) => r.value);
  if (autres.length === 0) return principales;
  const noms = autres.map((r) => r.label).join(', ');
  return [...principales, { key: CLE_AUTRES, label: libelleAutres(autres.length, nom), value: sommeAutres, tip: `${intitule} : ${noms}.` }];
}


export function SimpleView({ data }: Props) {
  const [drill, setDrill] = useState<Drill>({ kind: 'root' });
  const [sel, setSel] = useState<string | null>(null);
  const narrow = useNarrow();
  const { data: sim } = useJson<Simulateur>('simulateur.json');
  const go = (d: Drill) => { setSel(null); setDrill(d); };

  const rawRows = useMemo((): Row[] => {
    if (drill.kind === 'root') {
      const byRegion = new Map<string, number>();
      for (const p of data.pays) {
        if (p.net_2024 == null) continue;
        const v = verse(p);
        byRegion.set(p.region || 'Autre', (byRegion.get(p.region || 'Autre') || 0) + v);
      }
      const regionRows: Row[] = [...byRegion.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([region, value]) => ({
          key: region,
          label: region,
          value,
          tip: `${tipRegion(data, region)} Clique pour voir les pays.`,
          drill: { kind: 'region', region },
        }));

      const focus: Row[] = [
        {
          key: 'pack-afrique',
          label: 'Afrique (total OCDE)',
          value: data.packs.afrique.lignes.find((l) => l.code === 'F')?.net_2024 || 0,
          tip: (() => { const l = data.packs.afrique.lignes.find((x) => x.code === 'F'); return `Tous les pays d’Afrique selon le total de l’OCDE : ${frNum(l?.brut_2024 ?? 0, 0)} M $ versés au total, dont ${frNum(l?.multi_2024 ?? 0, 0)} M $ passés par des organisations internationales et attribués à l’Afrique. C’est un total de l’OCDE, pas la somme des pays affichés ici. Clique pour le détail par grande zone.`; })(),
          drill: { kind: 'pack', pack: 'afrique' },
        },
        {
          key: 'pack-maghreb',
          label: 'Maghreb (5 pays)',
          value: data.packs.maghreb.net_bilateral,
          tip: `Maroc, Algérie, Tunisie, Libye et Mauritanie, des partenaires proches de la France. Net bilatéral 2024 : ${frNum(data.packs.maghreb.net_bilateral, 0)} M $, dont ${[...data.packs.maghreb.pays].sort((a, b) => (b.net_2024 ?? 0) - (a.net_2024 ?? 0)).slice(0, 2).map((p) => `${p.nom} ${frNum(p.net_2024 ?? 0, 0)} M $`).join(' et ')}. Clique pour les cinq pays.`,
          drill: { kind: 'pack', pack: 'maghreb' },
        },
        {
          key: 'pack-ukraine',
          label: 'Ukraine (aide au développement)',
          value: data.pays.find((p) => p.code === 'UKR')?.net_2024 || 0,
          tip: `Aide au développement de la France à l’Ukraine : ${frNum(data.pays.find((p) => p.code === 'UKR')?.net_2024 ?? 0, 0)} M $ en 2024 L’aide militaire, comptée à part en milliards d’euros, n’en fait pas partie : clique pour le zoom Ukraine.`,
          drill: { kind: 'pack', pack: 'ukraine' },
        },
        {
          key: 'pack-pse',
          label: 'Territoires palestiniens',
          value: data.pays.find((p) => p.code === 'PSE')?.net_2024 || 0,
          tip: `Aide au développement de la France aux territoires palestiniens : ${frNum(data.pays.find((p) => p.code === 'PSE')?.net_2024 ?? 0, 0)} M $ en 2024, avec une part humanitaire. Pour Israël, l’OCDE ne compte aucune aide au développement de la France. Clique pour le détail.`,
          drill: { kind: 'pack', pack: 'palestine' },
        },
      ];
      if (data.multilaterales?.length) {
        const ue = data.multilaterales.filter((m) => m.code === '4EU002' || m.code === '4EU003');
        focus.push(
          {
            key: 'pack-ue',
            label: 'Via l’Union européenne (CE + FED)',
            value: ue.reduce((a, m) => a + (m.net_2024 || 0), 0),
            tip: (() => { const a = ue.reduce((t, m) => t + (m.net['2020'] || 0), 0), b = ue.reduce((t, m) => t + (m.net_2024 || 0), 0); return `La part de ce que la France verse au budget de l’UE qui est comptée comme aide au développement (Commission européenne et Fonds européen de développement). L’UE la redistribue ensuite, notamment vers l’Ukraine. ${frNum(a, 0)} M $ en 2020, ${frNum(b, 0)} M $ en 2024 : ${b >= a ? 'hausse' : 'baisse'} de ${frNum(Math.abs((b / a - 1) * 100), 0)} %. Le détail du budget européen est sur la page Europe.`; })(),
            drill: { kind: 'pack', pack: 'ue' },
          },
          {
            key: 'pack-multi',
            label: 'Organisations multilatérales',
            value: data.multilaterales.reduce((a, m) => a + (m.net_2024 || 0), 0),
            tip: `Ce que la France confie à des organisations internationales : Banque mondiale, agences de l’ONU, banques régionales de développement. Les plus gros bénéficiaires, hors Union européenne : ${[...data.multilaterales].filter((m) => m.code !== '4EU002' && m.code !== '4EU003').sort((a, b) => (b.net_2024 ?? 0) - (a.net_2024 ?? 0)).slice(0, 2).map((m) => tipMulti(data, m.code).nom).join(' et ')}. Ce ne sont pas des versements à un pays : chaque organisation décide de l’emploi. Clique pour la liste.`,
            drill: { kind: 'pack', pack: 'multi' },
          },
        );
      }
      return [...focus, ...regionRows.filter((r) => !['Maghreb', 'Europe', 'Moyen-Orient'].includes(r.label))];
    }

    if (drill.kind === 'region') {
      return data.pays
        .filter((p) => p.region === drill.region && p.net_2024 != null)
        .map((p) => ({
          key: p.code,
          label: p.nom,
          value: verse(p),
          tip: tipPays(data, p),
          drill: { kind: 'pays' as const, code: p.code },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'maghreb') {
      return data.packs.maghreb.pays
        .filter((p) => p.net_2024 != null)
        .map((p) => ({
          key: p.code,
          label: p.nom,
          value: p.net_2024 || 0,
          tip: `Maghreb : solde net ${frNum(p.net_2024, 1)} ; humanitaire ${frNum(p.huma_2024, 1)} M $.`,
          drill: { kind: 'pays', code: p.code },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'multi') {
      return (data.multilaterales || [])
        .filter((m) => m.net_2024 != null)
        .map((m) => { const t = tipMulti(data, m.code); return { key: m.code, label: t.nom, value: m.net_2024 || 0, tip: t.tip, drill: { kind: 'root' as const } }; });
    }

    if (drill.kind === 'pack' && drill.pack === 'ue') {
      const ue = (data.multilaterales || []).filter((m) => m.code === '4EU002' || m.code === '4EU003');
      const rows: Row[] = [];
      for (const m of ue) {
        for (const y of ['2020', '2022', '2024']) {
          if (m.net[y] != null) rows.push({ key: m.code + y, label: `${m.code === '4EU002' ? 'Commission' : 'FED'} ${y}`, value: m.net[y] || 0, tip: `${m.nom} : part « aide au développement » de la contribution française, ${y} (M $).`, drill: { kind: 'root' } });
        }
      }
      return rows;
    }

    if (drill.kind === 'pack' && drill.pack === 'afrique') {
      return data.packs.afrique.lignes
        .filter((l) => l.net_2024 != null)
        .map((l) => ({
          key: l.code,
          label: l.nom,
          value: l.net_2024 || 0,
          tip: `Total de l’OCDE pour cette zone : ${frNum(l.brut_2024 ?? 0, 0)} M $ versés, dont ${frNum(l.multi_2024 ?? 0, 0)} M $ passés par des organisations internationales. Ce n’est pas la somme de pays précis.`,
          drill: { kind: 'root' },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'ukraine') {
      const u = data.guerre.ukraine;
      const rowsU: Row[] = [
        {
          key: 'ukr-net',
          label: 'Aide directe de la France, 2024',
          value: u.apd_dac2a.net['2024'] || 0,
          tip: u.apd_dac2a.note,
          drill: { kind: 'pays', code: 'UKR' },
        },
        {
          key: 'ukr-multi',
          label: 'Multilatéral imputé 2024 (dont cascade UE)',
          value: u.apd_dac2a.multilateral_impute['2024'] || 0,
          tip: 'Part française de l’aide passée par l’UE et les organisations internationales, calculée par l’OCDE.',
          drill: { kind: 'pays', code: 'UKR' },
        },
      ];
      return rowsU;
    }

    if (drill.kind === 'pack' && drill.pack === 'palestine') {
      const ip = data.guerre.israel_palestine;
      const pse = ip.territoires_palestiniens;
      return [
        {
          key: 'pse-net',
          label: 'Territoires palestiniens, 2024',
          value: pse.net['2024'] || 0,
          tip: pse.note,
          drill: { kind: 'pays', code: 'PSE' },
        },
        {
          key: 'pse-huma',
          label: 'PSE : humanitaire 2024',
          value: pse.humanitaire['2024'] || 0,
          tip: 'Aide humanitaire, comptée dans l’aide au développement.',
          drill: { kind: 'pays', code: 'PSE' },
        },
        {
          key: 'isr',
          label: 'Israël : aide au développement',
          value: 0,
          tip: `${ip.israel.preuve} ${ip.israel.ne_pas_conclure}`,
          drill: { kind: 'root' },
        },
      ];
    }

    if (drill.kind === 'pays') {
      const p = data.pays.find((x) => x.code === drill.code);
      if (!p || !p.net) return [];
      return Object.entries(p.net)
        .filter(([, v]) => v != null)
        .map(([y, v], k, arr) => ({
          key: y,
          label: y,
          value: Math.max(v || 0, 0),
          ...((v || 0) < 0 ? { shown: 'remboursements > versements', short: '0' } : {}),
          tip: (v || 0) < 0
            ? `${y} : les remboursements de prêts reçus de ${p.nom} ont dépassé les versements (solde net ${frNum(v, 1)} M $). Ce n’est pas une aide négative : aucune aide nette cette année-là.`
            : `Aide nette de la France à ${p.nom} en ${y} (M $, après remboursements de prêts).${k > 0 && (arr[k - 1][1] || 0) > 0 ? ` ${(v || 0) >= (arr[k - 1][1] || 0) ? 'Hausse' : 'Baisse'} de ${frNum(Math.abs(((v || 0) / (arr[k - 1][1] || 1) - 1) * 100), 0)} % par rapport à ${arr[k - 1][0]}.` : ''}`,
          drill: { kind: 'pays', code: p.code },
        }));
    }
    return [];
  }, [data, drill]);
  const additif = (drill.kind === 'region') || (drill.kind === 'pack' && (drill.pack === 'multi' || drill.pack === 'maghreb'));
  const rows = useMemo(() => {
    const lignes = additif ? (drill.kind === 'region' ? regrouperAutres(rawRows, 'Les autres pays de la région, du plus gros au plus petit', 'pays') : regrouperAutres(rawRows, 'Les autres organisations, de la plus grosse à la plus petite', 'lignes')) : rawRows;
    return lignes.map((r) => ({ ...r, shown: `${frNum(r.value, 1)} M $`, short: frNum(r.value, 0) }));
  }, [rawRows, additif, drill.kind]);
  /** Total des lignes additives, ramené à l'habitant avec la population du simulateur (Insee) ; rien sans population. */
  const totalAffiche = additif ? rawRows.reduce((somme, r) => somme + r.value, 0) : null;
  const conversion = sim && totalAffiche != null ? usdVersEurParHabitant(sim, totalAffiche, data.annee_focus) : null;
  const autresUnites: AutreUnite[] = useMemo(() => {
    if (drill.kind !== 'pack' || drill.pack !== 'ukraine') return [];
    return data.guerre.ukraine.hors_apd_estimations
      .slice(0, 3)
      .filter((e) => e.valeur_basse != null)
      .map((e) => ({ key: e.libelle, label: e.libelle, shown: `${frNum(e.valeur_basse ?? 0, 2)} ${e.unite}` }));
  }, [data, drill]);

  const title =
    drill.kind === 'root'
      ? 'Par canal et par région'
      : drill.kind === 'region'
        ? `Région : ${drill.region}`
        : drill.kind === 'pack'
          ? drill.pack === 'maghreb'
            ? 'Maghreb'
            : drill.pack === 'afrique'
              ? 'Afrique (agrégats)'
              : drill.pack === 'ukraine'
                ? 'Ukraine : aide au développement et autres aides'
                : drill.pack === 'ue'
                  ? 'Via l’Union européenne'
                  : drill.pack === 'multi'
                    ? 'Organisations multilatérales'
                    : 'Israel / Territoires palestiniens'
          : `Pays : ${data.pays.find((p) => p.code === drill.code)?.nom || drill.code}`;

  const theme = COULEURS;
  const labelRoom = rows.some((r) => (r.short || '').length > 5);
  const colorOf = (r: Row, i: number) => {
    if (drill.kind === 'root') return r.key.startsWith('pack-') ? theme.series[i % theme.series.length] : theme.brand;
    if (r.key === CLE_AUTRES) return theme.muted;
    return theme.series[0];
  };
  const isContext = (r: Row) => drill.kind === 'root' && !r.key.startsWith('pack-');
    const cur = rows.find((r) => r.key === sel) || null;
  /** Clic ou clavier sur une barre. Au doigt : 1er tap = explication, 2e tap (ou bouton) = zoom. */
  const activateRow = (row: Row | undefined) => {
    if (!row) return;
    if (narrow && sel !== row.key) { setSel(row.key); return; }
    if (row.drill) go(row.drill);
  };

  return (
    <Card
      className="ui-card--aide-vue"
      kicker={drill.kind === 'root' ? `Vue d’ensemble, ${data.annee_focus}` : 'Zoom'}
      title={title}
      desc={
        <>
          La question : où va l’aide de la France aux pays en développement, et sous quelle forme ? Chaque barre est un montant versé, en millions de dollars (<Terme t="M $">M $</Terme>, chiffres de l’<Terme t="OCDE">OCDE</Terme>). L’aide peut être <Terme t="aide bilatérale">donnée directement</Terme> à un pays, ou confiée à des <Terme t="aide multilatérale">organisations internationales</Terme> ou à l’Union européenne. Les <Terme t="remboursements de prêts">remboursements de prêts</Terme> sont comptés à part, pas comme de l’aide.{' '}
          {narrow ? 'Touche une barre pour l’expliquer, touche-la encore pour zoomer.' : 'Survole une barre pour l’expliquer, clique pour zoomer.'}
        </>
      }
      actions={
        drill.kind !== 'root' ? (
          <Button variant="secondary" onClick={() => go({ kind: 'root' })}>
            <ArrowLeft aria-hidden /> Vue d’ensemble
          </Button>
        ) : undefined
      }
    >
      <ChartFrame
        label={`Graphique en barres : ${title}`}
        table={{ caption: `${title} (données du graphique)`, head: ['Élément', 'Valeur'], rows: rows.map((r) => [r.label, r.shown ?? frNum(r.value, 0)]) }}
        legend={
          drill.kind === 'root' ? (
            <>
              <span><i style={{ background: theme.series[0] }} />Focus (agrégats, canaux)</span>
              <span><i style={{ background: theme.brand, opacity: 0.35 }} />Régions (contexte)</span>
            </>
          ) : undefined
        }
      >
        <Barres
          key={JSON.stringify(drill)}
          barres={rows.map((r, i) => ({
            cle: r.key,
            libelle: r.label,
            valeur: r.value,
            etiquette: r.short ?? frNum(r.value, 0),
            couleur: colorOf(r, i),
            opacite: isContext(r) ? 0.35 : undefined,
            aria: `${r.label} : ${r.shown}. ${narrow ? 'Entrée pour l’explication' : r.drill ? 'Entrée pour zoomer' : 'Regroupement, sans zoom'}`,
          }))}
          graduations={graduations(Math.min(0, ...rows.map((r) => r.value)), Math.max(0, ...rows.map((r) => r.value)), narrow ? 2 : 4)}
          format={(v) => frNum(v, 0)}
          sel={sel}
          onActiver={(cle) => activateRow(rows.find((r) => r.key === cle))}
          info={narrow ? undefined : (cle) => { const p = rows.find((r) => r.key === cle); return p && <><strong>{p.label}</strong><div className="ui-tooltip__value">{p.shown}</div><p>{p.tip}</p>{p.drill && <em>Cliquez pour zoomer</em>}</>; }}
          largeurLibelle={narrow ? '7.75rem' : '12.5rem'}
          lignes={narrow ? 3 : 2}
          reserve={labelRoom ? '3.4em' : '2.6em'}
        />
      </ChartFrame>
      {drill.kind === 'root' && data.canaux_2024 && (
        <p className="ui-keymsg"><strong>À retenir :</strong> l’aide de la France en {data.annee_focus} représente {frNum(data.canaux_2024.total, 0)} M $. {frNum((data.canaux_2024.multilateral / data.canaux_2024.total) * 100, 0)} % passent par des organisations internationales, dont l’Union européenne, et non par un virement à un pays.</p>
      )}
      {!narrow && cur && (
        <div className="ui-explain" role="status">
          <strong>{cur.label}</strong>
          <div className="tnum">{cur.shown}</div>
          <p>{cur.tip}</p>
          {cur.drill && <Button variant="primary" onClick={() => go(cur.drill!)}>Zoomer <ArrowRight aria-hidden /></Button>}
        </div>
      )}
      {narrow && rows.length > 0 && <p className="ui-note">Touchez une barre : l’explication s’affiche en bas de l’écran.</p>}
      <Sheet open={narrow && !!cur} onClose={() => setSel(null)} label="Explication de la barre touchée">
        {cur && (
          <>
            <strong>{cur.label}</strong>
            <div className="ui-sheet__value tnum">{cur.shown}</div>
            <p>{cur.tip}</p>
            {cur.drill && <Button variant="primary" onClick={() => go(cur.drill!)}>Zoomer <ArrowRight aria-hidden /></Button>}
          </>
        )}
      </Sheet>
      {totalAffiche != null && (
        <p className="ui-note tnum">Total des lignes : {frNum(totalAffiche, 0)}{NB}M $
          {conversion && <>, {texteParHabitant(conversion.parHab)} (converti en euros au taux de change BCE, population Insee).</>}</p>
      )}
      {autresUnites.length > 0 && (
        <Callout tone="warn">
          <strong>Autres aides, hors aide au développement, dans d’autres unités.</strong> Elles ne sont pas des millions de dollars : on ne les compare pas aux barres. Fiabilité Kiel : partielle (méthode d’institut).
          <ul className="ui-prose">{autresUnites.map((a) => <li key={a.key}>{a.label} : <strong className="tnum">{a.shown}</strong></li>)}</ul>
        </Callout>
      )}
    </Card>
  );
}
