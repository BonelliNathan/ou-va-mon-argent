import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AideApp, Drill } from '../lib/types';
import { frNum } from '../lib/format';
import { useNarrow } from '../hooks/useNarrow';

const COLORS = ['#2f5d8a', '#c8693c', '#4f8a5b', '#8a6bb0', '#3d8c95', '#b0566f', '#7d7a3a', '#5b6d9e'];

type Props = { data: AideApp };

type Row = { key: string; label: string; value: number; tip: string; drill: Drill };

function CustomTip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.[0]) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tip">
      <strong>{p.label}</strong>
      <div>{frNum(p.value, 1)} M USD (2024, net APD)</div>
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

  const rows: Row[] = useMemo(() => {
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
          tip: `Somme des versements nets d'APD bilatérale française aux pays de cette zone (OCDE DAC2A). Cliquez pour voir les pays.`,
          drill: { kind: 'region', region },
        }));

      const focus: Row[] = [
        {
          key: 'pack-afrique',
          label: 'Afrique (agrégat OCDE)',
          value: data.packs.afrique.lignes.find((l) => l.code === 'F')?.net_2024 || 0,
          tip: 'Agrégat officiel OCDE « Afrique » (F), pas la somme manuelle des pays affichés.',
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
          label: 'Ukraine (APD nette)',
          value: data.pays.find((p) => p.code === 'UKR')?.net_2024 || 0,
          tip: "Seule l'APD OCDE. L'aide militaire (Md€) est hors APD — voir le zoom Ukraine.",
          drill: { kind: 'pack', pack: 'ukraine' },
        },
        {
          key: 'pack-pse',
          label: 'Territoires palestiniens',
          value: data.pays.find((p) => p.code === 'PSE')?.net_2024 || 0,
          tip: 'Receveur APD PSE. Israël : aucune série APD France dans DAC2A.',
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
          tip: `APD nette 2024. Multilatéral imputé : ${frNum(p.multi_2024, 1)} M USD (part d'organisations, pas un virement direct).`,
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
          tip: `Maghreb — net ${frNum(p.net_2024, 1)} ; humanitaire ${frNum(p.huma_2024, 1)} M USD.`,
          drill: { kind: 'pays', code: p.code },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'multi') {
      return (data.multilaterales || [])
        .filter((m) => m.net_2024 != null)
        .slice(0, 15)
        .map((m) => ({ key: m.code, label: m.nom, value: m.net_2024 || 0, tip: `Contribution nette de la France en 2024 (OCDE DAC2A, M USD).`, drill: { kind: 'root' } }));
    }

    if (drill.kind === 'pack' && drill.pack === 'ue') {
      const ue = (data.multilaterales || []).filter((m) => m.code === '4EU002' || m.code === '4EU003');
      const rows: Row[] = [];
      for (const m of ue) {
        for (const y of ['2020', '2022', '2024']) {
          if (m.net[y] != null) rows.push({ key: m.code + y, label: `${m.code === '4EU002' ? 'Commission' : 'FED'} ${y}`, value: m.net[y] || 0, tip: `${m.nom} — part APD de la contribution française, ${y} (M USD).`, drill: { kind: 'root' } });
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
          tip: 'Agrégat régional OCDE DAC2A.',
          drill: { kind: 'root' },
        }));
    }

    if (drill.kind === 'pack' && drill.pack === 'ukraine') {
      const u = data.guerre.ukraine;
      const rowsU: Row[] = [
        {
          key: 'ukr-net',
          label: 'APD nette bilatérale 2024',
          value: u.apd_dac2a.net['2024'] || 0,
          tip: u.apd_dac2a.note,
          drill: { kind: 'pays', code: 'UKR' },
        },
        {
          key: 'ukr-multi',
          label: 'Multilatéral imputé 2024 (dont cascade UE)',
          value: u.apd_dac2a.multilateral_impute['2024'] || 0,
          tip: 'Part française d’aide multilatérale/UE imputée à l’Ukraine par l’OCDE.',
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
          value: e.unite.includes('Md') ? v * 1000 : v, // rough: Md€ → « M » proxy for bar length only
          tip: `HORS APD · ${e.organisme}. Compté : ${e.ce_qui_est_compte.slice(0, 180)}… Ne compte pas : ${e.ce_qui_ne_l_est_pas.slice(0, 120)}… Fiabilité : ${e.fiabilite}.`,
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
          label: 'PSE — APD nette 2024',
          value: pse.net['2024'] || 0,
          tip: pse.note,
          drill: { kind: 'pays', code: 'PSE' },
        },
        {
          key: 'pse-huma',
          label: 'PSE — humanitaire 2024',
          value: pse.humanitaire['2024'] || 0,
          tip: 'Aide humanitaire incluse dans l’APD (mesure 216).',
          drill: { kind: 'pays', code: 'PSE' },
        },
        {
          key: 'isr',
          label: 'Israël — APD',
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
          tip: `Versements nets d'APD France → ${p.nom} en ${y} (M USD courants).`,
          drill: { kind: 'pays', code: p.code },
        }));
    }
    return [];
  }, [data, drill]);

  const title =
    drill.kind === 'root'
      ? 'Où va l’aide française ? (vue simple 2024)'
      : drill.kind === 'region'
        ? `Région : ${drill.region}`
        : drill.kind === 'pack'
          ? drill.pack === 'maghreb'
            ? 'Maghreb'
            : drill.pack === 'afrique'
              ? 'Afrique (agrégats)'
              : drill.pack === 'ukraine'
                ? 'Ukraine — APD et hors APD'
                : drill.pack === 'ue'
                  ? 'Via l’Union européenne'
                  : drill.pack === 'multi'
                    ? 'Organisations multilatérales'
                    : 'Israel / Territoires palestiniens'
          : `Pays : ${data.pays.find((p) => p.code === drill.code)?.nom || drill.code}`;

  return (
    <section className="panel">
      <div className="breadcrumb">
        {drill.kind !== 'root' && (
          <button type="button" className="linkish" onClick={() => go({ kind: 'root' })}>
            ← Vue d’ensemble
          </button>
        )}
        <h2>{title}</h2>
        <p className="lead">
          {narrow ? 'Touchez une barre pour une explication courte, touchez-la encore pour zoomer.' : 'Survolez une barre pour une explication courte. Cliquez pour un graphique plus précis.'} Unités APD : millions USD
          courants (OCDE). L’aide militaire Ukraine est hors APD (échelle différente).
        </p>
      </div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height={Math.max(300, rows.length * (narrow ? 44 : 36))}>
          <BarChart data={rows} layout="vertical" margin={{ left: 0, right: narrow ? 20 : 24, top: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" domain={[0, "dataMax"]} tickFormatter={(v) => frNum(v as number, 0)} tick={{ fontSize: narrow ? 10 : 12 }} />
            <YAxis type="category" dataKey="label" width={narrow ? 96 : 170} interval={0} tickFormatter={(s: string) => (narrow && s.length > 16 ? s.slice(0, 15) + '…' : s)} tick={{ fontSize: narrow ? 11 : 12 }} />
            {!narrow && <Tooltip content={<CustomTip />} />}
            <Bar
              isAnimationActive={false}
              dataKey="value"
              radius={[0, 6, 6, 0]}
              onClick={(d) => {
                const row = (d as unknown as { payload?: Row }).payload;
                if (!row) return;
                // Au doigt : 1er tap = explication, 2e tap (ou bouton) = zoom
                if (narrow && sel !== row.key) { setSel(row.key); return; }
                go(row.drill);
              }}
              cursor="pointer"
            >
              {rows.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {(() => {
        const cur = rows.find((r) => r.key === sel) || (narrow ? null : null);
        if (!cur) return narrow && rows.length ? <p className="note">Touchez une barre : explication ici. Touchez-la encore (ou « Zoomer ») pour le détail.</p> : null;
        return (
          <div className="explain" role="status">
            <strong>{cur.label}</strong>
            <div>{frNum(cur.value, 1)} (2024)</div>
            <p>{cur.tip}</p>
            <button type="button" className="zoom" onClick={() => go(cur.drill)}>Zoomer ›</button>
          </div>
        );
      })()}
      {drill.kind === 'pack' && drill.pack === 'ukraine' && (
        <p className="note warn">
          Attention : les barres « Md€ » hors APD sont converties ×1000 pour le dessin seulement — ce ne sont pas des M
          USD. Lisez le survol. Fiabilité Kiel = partiel (méthode d’institut).
        </p>
      )}
    </section>
  );
}
