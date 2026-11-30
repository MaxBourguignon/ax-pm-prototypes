/**
 * Viz: draws one tile spec { shape, viz, data } with AX tokens.
 * Charts are BUILD-CUSTOM (recharts, no DS node); bars reuse BreakdownBars.
 * Colour carries meaning only with a comparison: comparison series are muted
 * and dashed; categorical colours only where parts must be told apart.
 */
import React from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, Legend,
} from 'recharts';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { BreakdownBars } from '../InsightCards/InsightCard';
import { fmtValue } from './format';
import { PALETTE_KEYS } from './vizCatalog';

const COMPARE_LABEL = { prev: 'vs. previous edition', lastyear: 'vs. same period last year' };
const palette = PALETTE_KEYS.map((k) => DS[k]);
const axis = { tick: { fontSize: 11, fill: DS.textMuted }, axisLine: false, tickLine: false };
const tip = { contentStyle: { fontFamily: DS.ff, fontSize: 12 } };

export function Delta({ value, previous, compare }) {
  if (!compare || compare === 'none' || previous == null) return null;
  const pct = Math.round(((value - previous) / previous) * 100);
  const up = pct > 0;
  const color = pct === 0 ? DS.textSecondary : up ? DS.feedbackSuccess : DS.feedbackDanger;
  const Arrow = pct === 0 ? Ico.TrendFlat : up ? Ico.TrendUp : Ico.TrendDown;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, ...TY.labelMd, fontFamily: DS.ff, color }}>
      <Arrow s={14} c={color} />
      {up ? '+' : ''}{pct}% <span style={{ color: DS.textSecondary }}>{COMPARE_LABEL[compare]}</span>
    </span>
  );
}

function Frame({ children, h = 170 }) {
  return <div style={{ width: '100%', height: h }}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}

function SimpleTable({ columns, rows }) {
  const cell = { padding: '6px 8px', borderBottom: `1px solid ${DS.borderDivider}`, ...TY.bodySm, fontFamily: DS.ff };
  return (
    <div style={{ maxHeight: 200, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{columns.map((c, i) => <th key={c} style={{ ...cell, ...TY.labelMd, color: DS.textSecondary, textAlign: i ? 'right' : 'left' }}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{r.map((v, i) => (
          <td key={i} style={{ ...cell, color: DS.textDefault, textAlign: i ? 'right' : 'left' }}>{typeof v === 'number' ? v.toLocaleString('en-US') : v}</td>
        ))}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Heatmap({ rowLabels, colLabels, values }) {
  const max = Math.max(...values.flat());
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `48px repeat(${colLabels.length}, 1fr)`, gap: 3, alignItems: 'center' }}>
      <span />
      {colLabels.map((c) => <span key={c} style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted, textAlign: 'center' }}>{c}</span>)}
      {rowLabels.map((r, i) => (
        <React.Fragment key={r}>
          <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textSecondary }}>{r}</span>
          {values[i].map((v, j) => (
            <div key={j} title={`${r} ${colLabels[j]}: ${v}`} style={{ height: 22, borderRadius: 4, background: DS.brandPrimary, opacity: 0.08 + 0.92 * (v / max) }} />
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

function Funnel({ rows }) {
  const max = rows[0].value;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map((r, i) => (
        <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: `${Math.max(4, (r.value / max) * 100)}%`, height: 26, borderRadius: 4, background: DS.brandPrimary, opacity: 1 - i * 0.15 }} />
          </div>
          <span style={{ width: 160, display: 'flex', flexDirection: 'column', ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>
            <span style={{ ...TY.labelMd, color: DS.textStrong }}>{r.value.toLocaleString('en-US')}</span>
            <span>{r.label}{i > 0 && <span style={{ color: DS.textMuted }}> · {Math.round((r.value / rows[i - 1].value) * 100)}%</span>}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Viz({ tile, compare }) {
  const { shape, viz, data } = tile;
  const showPrev = (compare && compare !== 'none') || data.alwaysCompare;

  if (shape === 'single') {
    if (viz === 'progress') {
      const pct = Math.round((data.value / data.target) * 100);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ ...TY.headlineLg, fontFamily: DS.ff, color: DS.brandOnSurface }}>{fmtValue(data.value, data.fmt)}</span>
          <div style={{ height: 8, borderRadius: 4, background: DS.surfaceMuted }}><div style={{ width: `${Math.min(100, pct)}%`, height: '100%', borderRadius: 4, background: DS.brandPrimary }} /></div>
          <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>{pct}% of target {fmtValue(data.target, data.fmt)}</span>
        </div>
      );
    }
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ ...TY.headlineLg, fontFamily: DS.ff, color: DS.brandOnSurface }}>{fmtValue(data.value, data.fmt)}</span>
        <Delta value={data.value} previous={data.previous} compare={compare} />
      </div>
    );
  }

  if (shape === 'series') {
    const s = data.series;
    if (viz === 'table') return <SimpleTable columns={['Period', 'This period', ...(showPrev ? ['Comparison'] : [])]} rows={s.map((r) => [r.x, r.current ?? '', ...(showPrev ? [r.previous ?? ''] : [])])} />;
    if (viz === 'column') return (
      <Frame><BarChart data={s} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={DS.borderDivider} vertical={false} /><XAxis dataKey="x" {...axis} /><YAxis {...axis} /><ChartTooltip {...tip} />
        {showPrev && <Bar dataKey="previous" name="Comparison" fill={DS.neutral200} radius={[3, 3, 0, 0]} />}
        <Bar dataKey="current" name="This period" fill={DS.brandPrimary} radius={[3, 3, 0, 0]} />
      </BarChart></Frame>
    );
    if (viz === 'area') return (
      <Frame><AreaChart data={s} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={DS.borderDivider} vertical={false} /><XAxis dataKey="x" {...axis} /><YAxis {...axis} /><ChartTooltip {...tip} />
        {showPrev && <Area type="monotone" dataKey="previous" name="Comparison" stroke={DS.textMuted} strokeDasharray="4 4" fill="none" />}
        <Area type="monotone" dataKey="current" name="This period" stroke={DS.brandPrimary} fill={DS.brandPrimary} fillOpacity={0.15} />
      </AreaChart></Frame>
    );
    return (
      <Frame><LineChart data={s} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={DS.borderDivider} vertical={false} /><XAxis dataKey="x" {...axis} /><YAxis {...axis} /><ChartTooltip {...tip} />
        {showPrev && <Line type="monotone" dataKey="previous" name="Comparison" stroke={DS.textMuted} strokeDasharray="4 4" dot={false} strokeWidth={2} />}
        <Line type="monotone" dataKey="current" name="This period" stroke={DS.brandPrimary} dot={false} strokeWidth={2} />
      </LineChart></Frame>
    );
  }

  if (shape === 'category') {
    const rows = data.rows;
    if (viz === 'donut') return (
      <Frame h={180}><PieChart>
        <Pie data={rows} dataKey="value" nameKey="label" innerRadius={45} outerRadius={70} paddingAngle={2}>
          {rows.map((r, i) => <Cell key={r.label} fill={palette[i % palette.length]} />)}
        </Pie>
        <ChartTooltip {...tip} /><Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontFamily: DS.ff, fontSize: 12 }} />
      </PieChart></Frame>
    );
    if (viz === 'column') return (
      <Frame><BarChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={DS.borderDivider} vertical={false} /><XAxis dataKey="label" {...axis} /><YAxis {...axis} /><ChartTooltip {...tip} />
        <Bar dataKey="value" name="Value" fill={DS.brandPrimary} radius={[3, 3, 0, 0]} />
      </BarChart></Frame>
    );
    if (viz === 'funnel') return <Funnel rows={rows} />;
    if (viz === 'table') return <SimpleTable columns={[data.labelName ?? 'Group', data.valueName ?? 'Value']} rows={rows.map((r) => [r.label, r.value])} />;
    return <BreakdownBars rows={rows} />;
  }

  if (shape === 'matrix') {
    const { rowLabels, colLabels, values } = data;
    if (viz === 'table') return <SimpleTable columns={['', ...colLabels]} rows={rowLabels.map((r, i) => [r, ...values[i]])} />;
    if (viz === 'stacked') {
      const rows = colLabels.map((c, j) => Object.fromEntries([['x', c], ...rowLabels.map((r, i) => [r, values[i][j]])]));
      return (
        <Frame><BarChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={DS.borderDivider} vertical={false} /><XAxis dataKey="x" {...axis} /><YAxis {...axis} /><ChartTooltip {...tip} />
          {rowLabels.map((r, i) => <Bar key={r} dataKey={r} stackId="a" fill={palette[i % palette.length]} />)}
          <Legend wrapperStyle={{ fontFamily: DS.ff, fontSize: 11 }} />
        </BarChart></Frame>
      );
    }
    return <Heatmap rowLabels={rowLabels} colLabels={colLabels} values={values} />;
  }

  return <SimpleTable columns={data.columns} rows={data.rows} />;
}
