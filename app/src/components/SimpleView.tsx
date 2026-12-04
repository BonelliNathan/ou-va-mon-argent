import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AideApp, Drill } from '../lib/types';
import { frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Callout, Card, ChartFrame, Sheet } from '../ui';
import { useChartTheme } from '../ui/theme';
import { axisProps, EndLabel, FocusableBarShape, WrapTick, type FocusShapeProps } from '../ui/charts';


type Props = { data: AideApp };

/** `shown` : valeur réelle avec unité (survol, explication) ; `short` : étiquette en bout de barre. */
type Row = { key: string; label: string; value: number; tip: string; drill: Drill; shown?: string; short?: string };

function CustomTip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="ui-tooltip">
      <strong>{p.label}</strong>
      <div className="ui-tooltip__value">{p.shown}</div>
      <p>{p.tip}</p>
      <em>Cliquez pour zoomer</em>
    </div>
  );
}

export function SimpleView({ data }: Props) {
  const [drill, setDrill] = useState<Drill>({ kind: 'root' });
  const [sel, setSel] = useState<string | null>(null);
  const narrow = useNarrow();
  const go = (d: Drill) => { setSel(null); setDrill(d); };

  const rawRows = useMemo((): Row[] => {
    if (drill.kind === 'root') {
      const byRegion = new Map<string, number>();
      for (const p of data.pays) {
        const v = p.net_2024;
        if (v == null) continue;
        byRegion.set(p.region || 'Autre', (byRegion.get(p.region || 'Autre') || 0) + v);
      }
      const regionRows: Row[] = [...byRegion.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([region, value]) => ({
          key: region,
          label: region,
          value,
          tip: `Somme de l’aide versée directement par la France aux pays de cette zone (chiffres OCDE). Cliquez pour voir les pays.`,
          drill: { kind: 'region', region },
        }));

      const focus: Row[] = [
        {
          key: 'pack-afrique',
          label: 'Afrique (total OCDE)',
          value: data.packs.afrique.lignes.find((l) => l.code === 'F')?.net_2024 || 0,
          tip: 'Total « Afrique » calculé par l’OCDE, pas la somme des pays affichés.',
          drill: { kind: 'pack', pack: 'afrique' },
        },
        {
          key: 'pack-maghreb',
          label: 'Maghreb (5 pays)',
          value: data.packs.maghreb.net_bilateral,
          tip: 'Maroc + Algérie + Tunisie + Libye + Mauritanie, net bilatéral 2024.',
          drill: { kind: 'pack', pack: 'maghreb' },
        },
        {
          key: 'pack-ukraine',
          label: 'Ukraine (aide au développement)',
          value: data.pays.find((p) => p.code === 'UKR')?.net_2024 || 0,
          tip: "Aide au développement seulement. L’aide militaire (en milliards d’euros) n’en fait pas partie : voir le zoom Ukraine.",
          drill: { kind: 'pack', pack: 'ukraine' },
        },
        {
          key: 'pack-pse',
          label: 'Territoires palestiniens',
          value: data.pays.find((p) => p.code === 'PSE')?.net_2024 || 0,
          tip: 'Territoires palestiniens. Israël : l’OCDE ne compte aucune aide au développement de la France.',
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
            tip: "Part de la contribution française au budget de l'UE comptée comme aide au développement (Commission européenne + Fonds européen de développement). L'UE la redistribue ensuite, dont vers l'Ukraine.",
            drill: { kind: 'pack', pack: 'ue' },
          },
          {
            key: 'pack-multi',
            label: 'Organisations multilatérales',
            value: data.multilaterales.reduce((a, m) => a + (m.net_2024 || 0), 0),
            tip: 'Contributions de la France à la Banque mondiale, aux agences de l’ONU, etc. Ce ne sont pas des versements à un pays.',
            drill: { kind: 'pack', pack: 'multi' },
          },
        );
      }
      return [...focus, ...regionRows.filter((r) => !['Maghreb', 'Europe', 'Moyen-Orient'].includes(r.label))];
    }

    if (drill.kind === 'region') {
      return data.pays
        .filter((p) => p.region === drill.region && p.net_2024 != null)
        .sort((a, b) => (b.net_2024 || 0) - (a.net_2024 || 0))
        .slice(0, 25)
        .map((p) => ({
          key: p.code,
          label: p.nom,
          value: p.net_2024 || 0,
          tip: `Aide 2024. Part venant des organisations internationales : ${frNum(p.multi_2024, 1)} M $ (calculée par l’OCDE, pas un virement direct).`,
          drill: { kind: 'pays', code: p.code },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'maghreb') {
      return data.packs.maghreb.pays
        .filter((p) => p.net_2024 != null)
        .map((p) => ({
          key: p.code,
          label: p.nom,
          value: p.net_2024 || 0,
          tip: `Maghreb : net ${frNum(p.net_2024, 1)} ; humanitaire ${frNum(p.huma_2024, 1)} M $.`,
          drill: { kind: 'pays', code: p.code },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'multi') {
      return (data.multilaterales || [])
        .filter((m) => m.net_2024 != null)
        .slice(0, 15)
        .map((m) => ({ key: m.code, label: m.nom, value: m.net_2024 || 0, tip: `Contribution de la France en 2024 (chiffres OCDE, M $).`, drill: { kind: 'root' } }));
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
          tip: 'Total régional calculé par l’OCDE.',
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
      for (const e of u.hors_apd_estimations.slice(0, 3)) {
        const v = e.valeur_basse;
        if (v == null) continue;
        // Convert Md€ display as separate scale — show as value*1000 to keep chart readable? Better separate card.
        rowsU.push({
          key: e.libelle.slice(0, 40),
          label: `${e.libelle.slice(0, 42)}… (${e.unite})`,
          value: e.unite.includes('Md') ? v * 1000 : v, // Md€ ×1000 : longueur de barre seulement (voir l'avertissement)
          shown: `${frNum(v, 2)} ${e.unite}`,
          short: e.unite.includes('Md') ? `${frNum(v, 1)} Md€` : frNum(v, 0),
          tip: `HORS AIDE AU DÉVELOPPEMENT, ${e.organisme}. Compté : ${e.ce_qui_est_compte.slice(0, 180)}… Ne compte pas : ${e.ce_qui_ne_l_est_pas.slice(0, 120)}… Fiabilité : ${e.fiabilite}.`,
          drill: { kind: 'pack', pack: 'ukraine' },
        });
      }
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
        .map(([y, v]) => ({
          key: y,
          label: y,
          value: v || 0,
          tip: `Aide de la France à ${p.nom} en ${y} (M $).`,
          drill: { kind: 'pays', code: p.code },
        }));
    }
    return [];
  }, [data, drill]);
  const rows: Row[] = useMemo(() => rawRows.map((r) => ({ ...r, shown: r.shown ?? `${frNum(r.value, 1)} M $`, short: r.short ?? frNum(r.value, 0) })), [rawRows]);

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

  const theme = useChartTheme(narrow);
  const rowH = narrow ? 46 : 40;
  const labelRoom = rows.some((r) => (r.short || '').length > 5);
  const height = Math.max(260, rows.length * rowH + 40);
  const yWidth = narrow ? 124 : 200;
  const colorOf = (r: Row, i: number) => {
    if (drill.kind === 'root') return r.key.startsWith('pack-') ? theme.series[i % theme.series.length] : theme.brand;
    if (r.tip.startsWith('HORS AIDE AU DÉVELOPPEMENT')) return theme.accent;
    return theme.series[0];
  };
  const isContext = (r: Row) => drill.kind === 'root' && !r.key.startsWith('pack-');
    const cur = rows.find((r) => r.key === sel) || null;
  /** Clic ou clavier sur une barre. Au doigt : 1er tap = explication, 2e tap (ou bouton) = zoom. */
  const activateRow = (row: Row | undefined) => {
    if (!row) return;
    if (narrow && sel !== row.key) { setSel(row.key); return; }
    go(row.drill);
  };

  return (
    <Card
      kicker={drill.kind === 'root' ? `Vue d’ensemble, ${data.annee_focus}` : 'Zoom'}
      title={title}
      desc={
        <>
          {narrow ? 'Touchez une barre pour l’expliquer, touchez-la encore pour zoomer.' : 'Survolez une barre pour l’expliquer, cliquez pour zoomer.'} Montants en millions de dollars (M $), chiffres OCDE.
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
        height={height}
        label={`Graphique en barres : ${title}`}
        table={{ caption: `${title} (données du graphique)`, head: ['Élément', 'Valeur'], rows: rows.map((r) => [r.label, r.shown ?? frNum(r.value, 0)]) }}
        legend={
          drill.kind === 'root' ? (
            <>
              <span><i style={{ background: theme.series[0] }} />Focus (agrégats, canaux)</span>
              <span><i style={{ background: theme.brand, opacity: 0.35 }} />Régions (contexte)</span>
            </>
          ) : drill.kind === 'pack' && drill.pack === 'ukraine' ? (
            <>
              <span><i style={{ background: theme.series[0] }} />Aide au développement (M $)</span>
              <span><i style={{ background: theme.accent }} />Autres aides (milliards d’euros, longueur indicative)</span>
            </>
          ) : undefined
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart key={JSON.stringify(drill)} data={rows} layout="vertical" margin={{ left: 0, right: (narrow ? 44 : 56) + (labelRoom ? 14 : 0), top: 4, bottom: 4 }} barCategoryGap={narrow ? 10 : 9}>
            <CartesianGrid horizontal={false} stroke={theme.grid} />
            <XAxis type="number" domain={[0, 'dataMax']} tickFormatter={(v) => frNum(v as number, 0)} {...axisProps(theme)} tickCount={narrow ? 3 : 5} />
            <YAxis type="category" dataKey="label" width={yWidth} interval={0} axisLine={false} tickLine={false} tick={(p: object) => <WrapTick {...p} max={narrow ? 18 : 26} theme={theme} />} />
            {!narrow && <Tooltip content={<CustomTip />} cursor={{ fill: theme.grid, opacity: 0.6 }} wrapperStyle={{ outline: 'none', zIndex: 40 }} />}
            <Bar
              isAnimationActive={theme.animate}
              animationDuration={theme.duration}
              animationEasing="ease-out"
              dataKey="value"
              radius={0}
              onClick={(d) => activateRow((d as unknown as { payload?: Row }).payload)}
              cursor="pointer"
              shape={(props: object) => (
                <FocusableBarShape
                  {...(props as FocusShapeProps)}
                  onActivate={(_i, payload) => activateRow(payload as Row | undefined)}
                  ariaFor={(_i, payload) => {
                    const r = payload as Row;
                    return `${r.label} : ${r.shown}. ${narrow ? 'Entrée pour l’explication' : 'Entrée pour zoomer'}`;
                  }}
                />
              )}
            >
              {rows.map((r, i) => (
                <Cell key={r.key} fill={colorOf(r, i)} fillOpacity={isContext(r) ? 0.35 : sel && sel !== r.key ? 0.45 : 1} />
              ))}
              <LabelList dataKey="short" content={(props: object) => <EndLabel {...props} fill={theme.ink} fontSize={theme.fontSize} />} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
      {!narrow && cur && (
        <div className="ui-explain" role="status">
          <strong>{cur.label}</strong>
          <div className="tnum">{cur.shown}</div>
          <p>{cur.tip}</p>
          <Button variant="primary" onClick={() => go(cur.drill)}>Zoomer <ArrowRight aria-hidden /></Button>
        </div>
      )}
      {narrow && rows.length > 0 && <p className="ui-note">Touchez une barre : l’explication s’affiche en bas de l’écran.</p>}
      <Sheet open={narrow && !!cur} onClose={() => setSel(null)} label="Explication de la barre touchée">
        {cur && (
          <>
            <strong>{cur.label}</strong>
            <div className="ui-sheet__value tnum">{cur.shown}</div>
            <p>{cur.tip}</p>
            <Button variant="primary" onClick={() => go(cur.drill)}>Zoomer <ArrowRight aria-hidden /></Button>
          </>
        )}
      </Sheet>
      {drill.kind === 'pack' && drill.pack === 'ukraine' && (
        <Callout tone="warn">
          <strong>Échelles différentes.</strong> Les barres « autres aides » sont en milliards d’euros, agrandies pour le dessin : ce ne sont pas des millions de dollars. Lisez le détail de chaque barre. Fiabilité Kiel : partielle (méthode d’institut).
        </Callout>
      )}
    </Card>
  );
}
