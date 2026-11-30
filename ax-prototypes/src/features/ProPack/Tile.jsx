/**
 * Tile: one tile on a Pro Pack dashboard, in one of four forms.
 *
 *   number      value + % change vs. the comparison
 *   line        per week, this period against the comparison (BUILD-CUSTOM, recharts)
 *   cumulative  sales to event day, editions lined up (BUILD-CUSTOM, recharts)
 *   bars        ranked breakdown (REUSE BreakdownBars from InsightCards)
 *
 * Colour only carries meaning with a comparison: the comparison line is muted
 * and dashed, the current line brand. Green/red only on the % change.
 */
import React from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip as ChartTooltip, CartesianGrid } from 'recharts';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import Card from '../../components/Card';
import IconBtn from '../../components/Iconbtn';
import Tooltip from '../../components/Tooltip';
import Skeleton from '../../components/Skeleton';
import { BreakdownBars } from '../InsightCards/InsightCard';
import { fmtValue } from './format';


const COMPARE_LABEL = { prev: 'vs. previous edition', lastyear: 'vs. same period last year' };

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

function SeriesChart({ series, compare, height = 150 }) {
  const showPrev = compare && compare !== 'none';
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={DS.borderDivider} vertical={false} />
          <XAxis dataKey="x" tick={{ fontSize: 11, fill: DS.textMuted }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: DS.textMuted }} axisLine={false} tickLine={false} />
          <ChartTooltip contentStyle={{ fontFamily: DS.ff, fontSize: 12 }} />
          {showPrev && <Line type="monotone" dataKey="previous" name="Comparison" stroke={DS.textMuted} strokeDasharray="4 4" dot={false} strokeWidth={2} />}
          <Line type="monotone" dataKey="current" name="This period" stroke={DS.brandPrimary} dot={false} strokeWidth={2} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TileBody({ tile, compare }) {
  if (tile.form === 'number') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ ...TY.headlineLg, fontFamily: DS.ff, color: DS.brandOnSurface }}>{fmtValue(tile.value, tile.fmt)}</span>
        <Delta value={tile.value} previous={tile.previous} compare={compare} />
      </div>
    );
  }
  if (tile.form === 'bars') return <BreakdownBars rows={tile.rows} />;
  return <SeriesChart series={tile.series} compare={tile.form === 'cumulative' && compare === 'none' ? 'prev' : compare} />;
}

export function TileSkeleton() {
  return (
    <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 150 }}>
      <Skeleton w="60%" h={12} />
      <Skeleton w="40%" h={28} />
      <Skeleton w="80%" h={10} />
    </Card>
  );
}

export default function Tile({ tile, compare, highlight, onDetail }) {
  const wide = tile.form === 'line' || tile.form === 'cumulative';
  return (
    <div style={{ gridColumn: wide ? 'span 2' : 'span 1', transition: 'box-shadow 0.4s',
                  boxShadow: highlight ? `0 0 0 2px ${DS.brandPrimary}` : 'none', borderRadius: 12 }}>
      <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong, flex: 1 }}>{tile.title}</span>
          <Tooltip label="How this is calculated">
            <IconBtn icon={<Ico.Info s={16} />} kind="Ghost" size="Sm" aria-label="How this is calculated" onClick={() => onDetail(tile)} />
          </Tooltip>
        </div>
        <TileBody tile={tile} compare={compare} />
      </Card>
    </div>
  );
}
