/**
 * ArenaPulse studio — usage monitoring for ArenaPulse, the AI agent.
 * Reached from the account menu (top-right avatar).
 *
 *   1. Plan       KPI cards: package, monthly limit, this month usage
 *                 + the monthly quota bar
 *   2. Usage      daily requests over the last 7 / 30 / 60 days, stacked by tool
 *   3. Tools      the ArenaPulse engines; Workflow engine is greyed out (not yet
 *                 available)
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
} from 'recharts';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { PageHeader } from '../../components/PageHeader';
import { KpiCard } from '../../components/Kpi';
import { Chip } from '../../components/Chip';
import { Btn } from '../../components/Btn';
import { Badge } from '../../components/Tag';
import { Skeleton } from '../../components/Skeleton';
import { ErrorState } from '../../components/Feedback';
import { StatePreview } from '../../components/StatePreview';
import { Section, Note } from '../Loyalty/LoyaltyUI';
import { TODAY, PACKAGES, PLAN, TOOLS, DAILY_USAGE } from './arenapulseMock';

const nf = new Intl.NumberFormat('en-GB');
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

const AXIS = { fontSize: 12, fill: DS.textSecondary, fontFamily: DS.ff };
const PERIODS = [
  { id: 7, label: 'Last 7 days' },
  { id: 30, label: 'Last 30 days' },
  { id: 60, label: 'Last 60 days' },
];
const TOOL_ICONS = { segmentation: Ico.Filter, report: Ico.Chart, workflow: Ico.Workflow };
const CHART_TOOLS = TOOLS.filter((t) => t.enabled);

const SHELL = {
  background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusXl,
  boxShadow: DS.shadowSm, boxSizing: 'border-box',
};

// Requests made since the 1st of the current month, per tool.
const MONTH_ROWS = DAILY_USAGE.filter(
  (d) => d.date.getMonth() === TODAY.getMonth() && d.date.getFullYear() === TODAY.getFullYear(),
);
const MONTH_BY_TOOL = Object.fromEntries(
  TOOLS.map((t) => [t.id, MONTH_ROWS.reduce((s, d) => s + (d[t.id] ?? 0), 0)]),
);
const MONTH_TOTAL = Object.values(MONTH_BY_TOOL).reduce((a, b) => a + b, 0);

// ── Quota bar ────────────────────────────────────────────────────────────────
function QuotaBar({ used, limit }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const tone = pct >= 100 ? DS.feedbackError : pct >= 80 ? DS.feedbackWarning : DS.actionPrimary;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>
          <strong style={{ color: DS.textStrong }}>{nf.format(used)}</strong> of {nf.format(limit)} requests used
        </span>
        <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{pct}%</span>
      </div>
      <div style={{ height: 8, borderRadius: DS.radiusPill, background: DS.surfaceMuted, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: DS.radiusPill, background: tone,
                      transition: `width ${DS.durFast} ${DS.ease}` }} />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {CHART_TOOLS.map((t) => (
          <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...TY.labelMd, fontFamily: DS.ff, color: DS.textDefault }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.color }} />
            {t.name} · {nf.format(MONTH_BY_TOOL[t.id])}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Usage chart ──────────────────────────────────────────────────────────────
function UsageTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div style={{ ...SHELL, borderRadius: DS.radiusLg, padding: '8px 12px', fontFamily: DS.ff, minWidth: 180 }}>
      <div style={{ ...TY.labelMd, color: DS.textSecondary, marginBottom: 6 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6, ...TY.bodySm, color: DS.textDefault }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
          <span style={{ flex: 1 }}>{p.name}</span>
          <strong style={{ color: DS.textStrong }}>{nf.format(p.value)}</strong>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, paddingTop: 6,
                    borderTop: `1px solid ${DS.borderTableSep}`, ...TY.bodySm, color: DS.textDefault }}>
        <span>Total</span>
        <strong style={{ color: DS.textStrong }}>{nf.format(total)}</strong>
      </div>
    </div>
  );
}

function UsageChart({ days }) {
  const data = DAILY_USAGE.slice(-days).map((d) => ({ ...d, label: dayFmt.format(d.date) }));
  const total = data.reduce((s, d) => s + CHART_TOOLS.reduce((a, t) => a + d[t.id], 0), 0);
  const tick = days <= 7 ? 0 : days <= 30 ? 4 : 9;
  return (
    <>
      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
        <div>
          <div style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>Requests</div>
          <div style={{ ...TY.titleMd, fontFamily: DS.ff, color: DS.textStrong }}>{nf.format(total)}</div>
        </div>
        <div>
          <div style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>Daily average</div>
          <div style={{ ...TY.titleMd, fontFamily: DS.ff, color: DS.textStrong }}>{nf.format(Math.round(total / days))}</div>
        </div>
      </div>
      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap={days <= 7 ? '35%' : '20%'}>
            <CartesianGrid stroke={DS.borderDivider} vertical={false} />
            <XAxis dataKey="label" tick={AXIS} axisLine={{ stroke: DS.borderDefault }} tickLine={false} interval={tick} />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => nf.format(v)} />
            <RTooltip content={<UsageTooltip />} cursor={{ fill: DS.surfaceSubtle }} />
            {CHART_TOOLS.map((t, i) => (
              <Bar key={t.id} dataKey={t.id} name={t.name} stackId="usage" fill={t.color}
                   radius={i === CHART_TOOLS.length - 1 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        {CHART_TOOLS.map((t) => (
          <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...TY.labelMd, fontFamily: DS.ff, color: DS.textDefault }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: t.color }} />
            {t.name}
          </span>
        ))}
      </div>
    </>
  );
}

// ── Tool card ────────────────────────────────────────────────────────────────
function ToolCard({ tool, used }) {
  const navigate = useNavigate();
  const Icon = TOOL_ICONS[tool.id];
  const off = !tool.enabled;
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 12, padding: 16, boxSizing: 'border-box',
      borderRadius: DS.radiusLg, border: `1px solid ${DS.borderDefault}`,
      background: off ? DS.surfaceSubtle : DS.surfaceCanvas, fontFamily: DS.ff,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <span style={{
          width: 40, height: 40, borderRadius: DS.radiusMd, flexShrink: 0,
          background: off ? DS.surfaceMuted : DS.brandPrimarySubtle,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon s={20} c={off ? DS.textDisabled : DS.actionPrimary} />
        </span>
        {off && <Badge tone="neutral">Coming soon</Badge>}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TY.bodyMdBold, color: off ? DS.textDisabled : DS.textStrong }}>{tool.name}</div>
        <div style={{ ...TY.bodySm, color: off ? DS.textDisabled : DS.textSecondary, marginTop: 4 }}>{tool.description}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ ...TY.labelMd, color: off ? DS.textDisabled : DS.textSecondary }}>
          {off ? 'Not available yet' : `${nf.format(used)} requests this month`}
        </span>
        <Btn type="Secondary" size="Sm" disabled={off} iconRight={<Ico.ArrowRightSmall />}
             onClick={() => tool.link && navigate(tool.link)}>
          Open
        </Btn>
      </div>
    </div>
  );
}

// ── Loading ──────────────────────────────────────────────────────────────────
function StudioSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ ...SHELL, flex: '1 1 200px', minWidth: 200, minHeight: 112, padding: 20,
                                display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Skeleton w={120} h={12} r={3} />
            <Skeleton w={80} h={28} r={4} />
            <Skeleton w={140} h={12} r={3} />
          </div>
        ))}
      </div>
      <div style={{ ...SHELL, padding: '16px 20px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Skeleton w={160} h={20} r={4} />
        <Skeleton w="100%" h={280} r={8} />
      </div>
      <div style={{ ...SHELL, padding: '16px 20px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Skeleton w={160} h={20} r={4} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          {[1, 2, 3].map((i) => <Skeleton key={i} w="100%" h={180} r={8} />)}
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function ArenaPulseStudio() {
  const [pageState, setPageState] = React.useState('ready');
  const [quota, setQuota] = React.useState('actual');
  const [days, setDays] = React.useState(30);

  const pkg = PACKAGES.find((p) => p.id === PLAN.packageId);
  // The quota preview overrides the month's total so the warning states can be reviewed.
  const used = quota === 'near' ? Math.round(pkg.limit * 0.92) : quota === 'reached' ? pkg.limit : MONTH_TOTAL;
  const pct = Math.round((used / pkg.limit) * 100);
  const resets = dayFmt.format(PLAN.renewsOn);

  function renderContent() {
    if (pageState === 'loading') return <StudioSkeleton />;
    if (pageState === 'error') {
      return <ErrorState title="Couldn't load ArenaPulse usage." sub="Try again in a few minutes." />;
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Plan */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <KpiCard label="Package" value={pkg.name} sub="Billed monthly" />
          <KpiCard label="Monthly limit" value={nf.format(pkg.limit)} sub={`Requests · resets on ${resets}`} />
          <KpiCard label="This month usage" value={nf.format(used)} sub={`${pct}% of the monthly limit`} />
        </div>

        <Section title="Monthly quota" sub={`${pkg.name} package · ${nf.format(pkg.limit)} requests per month`}>
          <QuotaBar used={used} limit={pkg.limit} />
          {pct >= 100 ? (
            <Note tone="error">
              You've reached your monthly limit. ArenaPulse is paused until {resets}. Contact your account manager to upgrade your package.
            </Note>
          ) : pct >= 80 ? (
            <Note tone="info">
              You've used {pct}% of this month's requests. ArenaPulse pauses when the limit is reached and resumes on {resets}.
            </Note>
          ) : null}
        </Section>

        {/* Usage */}
        <Section
          title="Usage"
          sub="Requests sent to ArenaPulse per day, by tool"
          right={(
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PERIODS.map((p) => (
                <Chip key={p.id} label={p.label} selected={days === p.id} onClick={() => setDays(p.id)} />
              ))}
            </div>
          )}
        >
          <UsageChart days={days} />
        </Section>

        {/* Tools */}
        <Section title="Tools" sub="The ArenaPulse engines available in your workspace">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {TOOLS.map((t) => <ToolCard key={t.id} tool={t} used={MONTH_BY_TOOL[t.id]} />)}
          </div>
        </Section>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', fontFamily: DS.ff, display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <PageHeader
        title="ArenaPulse studio"
        description="Monitor how your team uses ArenaPulse, your AI agent, and open its tools."
      />

      {renderContent()}

      <StatePreview groups={[
        {
          label: 'State',
          value: pageState,
          onChange: setPageState,
          options: [
            { id: 'ready', label: 'Ready' },
            { id: 'loading', label: 'Loading' },
            { id: 'error', label: 'Error' },
          ],
        },
        {
          label: 'Quota',
          value: quota,
          onChange: setQuota,
          options: [
            { id: 'actual', label: 'Normal' },
            { id: 'near', label: 'Near limit' },
            { id: 'reached', label: 'Limit reached' },
          ],
        },
      ]} />
    </div>
  );
}
