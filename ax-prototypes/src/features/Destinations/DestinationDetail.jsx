/**
 * Destinations — destination detail (/destinations/:id). Spec §3.3.
 * Tabs: Overview · Syncs · Inbound (two-way destinations only, e.g. Wallet) ·
 * Field mapping · History. "+ New sync" opens the 5-step wizard; Message on
 * Wallet opens the push composer. Arriving from a segment's "Send to…" opens the
 * composer (Wallet) or the wizard (others) with that segment pre-filled.
 * BUILD-CUSTOM: the 30-day sends chart (recharts, no DS chart node).
 */
import React from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import { StatusBadge } from '../../components/Tag';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import PageHeader from '../../components/PageHeader';
import KpiCard from '../../components/Kpi';
import Tabs from '../../components/Tabs';
import ActionMenu from '../../components/ActionMenu';
import { EmptyState } from '../../components/Feedback';
import { Section, Note, DestLogo, DestStatus, SyncTypeBadge, KpiRow, SimpleTable } from './DestinationsUI';
import { useDestinations, addSync, runSyncNow, toggleSync, toggleDestination } from './destinationsStore';
import { FREQUENCIES, EVENT_TYPES, WALLET_INBOUND, WALLET_STATS, NOW, fmt, ago, fmtDateTime, within30d } from './destinationsMock';
import SyncWizard from './SyncWizard';
import WalletComposer from './WalletComposer';

const RUN_STATUS = {
  success:   { badge: 'success', label: 'Success' },
  partial:   { badge: 'warning', label: 'Partial' },
  failed:    { badge: 'error',   label: 'Failed' },
  scheduled: { badge: 'info',    label: 'Scheduled' },
};
const SYNC_STATUS = { active: { badge: 'success', label: 'Active' }, paused: { badge: 'inactive', label: 'Paused' }, error: { badge: 'error', label: 'Error' } };

const sourceLabel = (s) => (s.source.kind === 'segment' ? s.source.segmentName
  : s.source.eventTypes.map((id) => EVENT_TYPES.find((e) => e.id === id)?.label ?? id).join(', '));

function SendsChart({ runs }) {
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(NOW.getTime() - (29 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    return { day: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), key, sent: 0 };
  });
  runs.forEach((r) => { const row = days.find((x) => x.key === r.startedAt.slice(0, 10)); if (row) row.sent += r.sent; });
  return (
    <div style={{ height: 200 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={days} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={DS.borderSubtle} vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: DS.textMuted }} interval={4} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: DS.textMuted }} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
          <RTooltip formatter={(v) => [fmt(v), 'Contacts sent']} contentStyle={{ fontFamily: DS.ff, fontSize: 12, borderRadius: 8 }} />
          <Area type="monotone" dataKey="sent" stroke={DS.actionPrimary} fill={DS.brandPrimarySubtle} strokeWidth={2} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const store = useDestinations();
  const dest = store.destinations.find((d) => d.id === id);
  const sendSegment = location.state?.sendSegment ?? null;

  const [tab, setTab] = React.useState('overview');
  const [wizard, setWizard] = React.useState(() => (sendSegment && dest && dest.id !== 'wallet' ? { preset: sendSegment } : null));
  const [composer, setComposer] = React.useState(() => (sendSegment && dest?.id === 'wallet' ? { preset: sendSegment } : null));
  const [settings, setSettings] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2800); };

  // The segment rides in router state once; clear it so a reload doesn't reopen the modal.
  React.useEffect(() => { if (sendSegment) navigate(location.pathname, { replace: true, state: null }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!dest || dest.status === 'available') {
    return (
      <EmptyState icon={<Ico.Share s={24} c={DS.textSecondary} />} title="Destination not connected"
        sub="Connect it from the catalogue first." cta={<Btn onClick={() => navigate('/destinations')}>Back to Destinations</Btn>} />
    );
  }

  const syncs = store.syncs.filter((s) => s.destinationId === dest.id);
  const runs = store.runs.filter((r) => r.destinationId === dest.id);
  const done = runs.filter((r) => r.status !== 'scheduled');
  const recent = done.filter((r) => within30d(r.startedAt));
  const sent30 = recent.reduce((n, r) => n + r.sent, 0);
  const okRate = recent.length ? Math.round((recent.filter((r) => r.status === 'success').length / recent.length) * 1000) / 10 : 100;
  const twoWay = dest.direction === 'two_way';
  const syncName = (sid) => store.syncs.find((s) => s.id === sid)?.name ?? '—';

  const createSync = (sync, run) => {
    addSync(sync, run);
    setWizard(null);
    setTab('syncs');
    notify(`Sync “${sync.name}” created — first send done`);
  };
  const sendPush = (p) => {
    addSync(
      { destinationId: 'wallet', name: `Push — ${p.title}`, type: 'message', frequency: 'one_shot', base: p.reach,
        source: { kind: 'segment', segmentId: 'custom', segmentName: p.segmentName } },
      p.scheduledAt ? { status: 'scheduled', sent: p.reach, skipped: p.excluded, startedAt: p.scheduledAt }
        : { status: 'success', sent: p.reach, skipped: p.excluded },
    );
    setComposer(null);
    setTab('history');
    notify(p.scheduledAt ? `Push scheduled — ${fmtDateTime(p.scheduledAt)}` : 'Push sent');
  };

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'syncs', label: `Syncs (${syncs.length})` },
    ...(twoWay ? [{ value: 'inbound', label: 'Inbound' }] : []),
    { value: 'mapping', label: 'Field mapping' },
    { value: 'history', label: 'History' },
  ];

  const historyCols = [
    { key: 'startedAt', label: 'Date', render: (r) => fmtDateTime(r.startedAt) },
    { key: 'sync', label: 'Sync', render: (r) => syncName(r.syncId) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={RUN_STATUS[r.status].badge}>{RUN_STATUS[r.status].label}</StatusBadge> },
    { key: 'sent', label: 'Sent', align: 'right', render: (r) => fmt(r.sent) },
    { key: 'skipped', label: 'Skipped', align: 'right', render: (r) => fmt(r.skipped) },
    { key: 'error', label: 'What to do', wrap: true, render: (r) => (r.error ? <span style={{ color: r.status === 'failed' ? DS.feedbackErrorText : DS.textSecondary }}>{r.error}</span> : '—') },
  ];

  const content = {
    overview: (
      <>
        <KpiRow>
          <KpiCard label="Contacts sent (last 30 days)" value={fmt(sent30)} sub={`${recent.length} sends`} />
          <KpiCard label="Success rate" value={`${okRate} %`} sub={`${recent.filter((r) => r.status !== 'success').length} send(s) to review`} />
          <KpiCard label="Last run" value={done[0] ? ago(done[0].startedAt) : '—'} sub={done[0] ? syncName(done[0].syncId) : ''} />
          {twoWay && <KpiCard label="Installation rate" value={`${Math.round((WALLET_STATS.installed30d / WALLET_STATS.ticketsSold30d) * 100)} %`} sub="Passes installed / tickets sold" />}
        </KpiRow>
        <Section title="Sends over the last 30 days" sub="Contacts and events sent each day, all syncs together.">
          <SendsChart runs={recent} />
        </Section>
        <Section title="Last 5 runs" right={<Btn type="Ghost" size="Sm" onClick={() => setTab('history')}>See full history</Btn>}>
          <SimpleTable columns={historyCols.slice(0, 5)} rows={runs.slice(0, 5)} />
        </Section>
      </>
    ),
    syncs: (
      <Section title="Syncs" sub="What Arenametrix sends to this tool, from which source and how often."
        right={<Btn iconLeft={<Ico.Plus s={16} c={DS.textOnBrand} />} disabled={dest.status === 'paused'} onClick={() => setWizard({ preset: null })}>New sync</Btn>}>
        <SimpleTable empty="No sync yet. Create one to start sending." columns={[
          { key: 'name', label: 'Name', wrap: true, render: (s) => <span style={{ ...TY.bodyMdBold, color: DS.textStrong }}>{s.name}</span> },
          { key: 'type', label: 'Type', render: (s) => <SyncTypeBadge type={s.type} /> },
          { key: 'source', label: 'Source', wrap: true, render: sourceLabel },
          { key: 'frequency', label: 'Frequency', render: (s) => FREQUENCIES[s.frequency] },
          { key: 'last', label: 'Last run', render: (s) => { const r = runs.find((x) => x.syncId === s.id); return r ? (r.status === 'scheduled' ? `Scheduled ${fmtDateTime(r.startedAt)}` : ago(r.startedAt)) : '—'; } },
          { key: 'volume', label: 'Volume', align: 'right', render: (s) => { const r = runs.find((x) => x.syncId === s.id); return r ? fmt(r.sent) : '—'; } },
          { key: 'status', label: 'Status', render: (s) => <StatusBadge status={SYNC_STATUS[s.status].badge}>{SYNC_STATUS[s.status].label}</StatusBadge> },
          { key: 'actions', label: '', align: 'right', render: (s) => (
            <ActionMenu items={[
              { label: 'Run now', icon: <Ico.Refresh s={16} c={DS.textSecondary} />, disabled: s.status === 'paused', onClick: () => { runSyncNow(s.id); notify(`“${s.name}” sent`); } },
              { label: s.status === 'paused' ? 'Resume' : 'Pause', icon: <Ico.Clock s={16} c={DS.textSecondary} />, onClick: () => toggleSync(s.id) },
              { label: 'Edit', icon: <Ico.Edit s={16} c={DS.textSecondary} />, onClick: () => notify('Editing a sync opens the same wizard (not in this prototype).') },
            ]} />
          ) },
        ]} rows={syncs} />
      </Section>
    ),
    inbound: (
      <>
        <Note>These events are stored on each ticket and available in Segmentation (Ticketing › Wallet pass).</Note>
        <KpiRow>
          <KpiCard label="Passes installed (30 days)" value={fmt(WALLET_STATS.installed30d)} sub="Event “Pass installed”" />
          <KpiCard label="Passes uninstalled (30 days)" value={fmt(WALLET_STATS.uninstalled30d)} sub="Event “Pass uninstalled”" />
          <KpiCard label="Installation rate" value={`${Math.round((WALLET_STATS.installed30d / WALLET_STATS.ticketsSold30d) * 100)} %`}
            sub={`${fmt(WALLET_STATS.installed30d)} passes installed / ${fmt(WALLET_STATS.ticketsSold30d)} tickets sold`} />
        </KpiRow>
        <Section title="Latest events" sub="What came back from the fans' phones, most recent first.">
          <SimpleTable columns={[
            { key: 'type', label: 'Event', render: (e) => (e.type === 'pass_installed'
              ? <StatusBadge status="success">Pass installed</StatusBadge> : <StatusBadge status="inactive">Pass uninstalled</StatusBadge>) },
            { key: 'customerName', label: 'Contact', render: (e) => <Link to={`/contacts/${e.customerId}`} style={{ color: DS.brandOnSurface, textDecoration: 'none' }}>{e.customerName}</Link> },
            { key: 'ticketId', label: 'Ticket' },
            { key: 'eventName', label: 'Match' },
            { key: 'at', label: 'When', render: (e) => ago(e.at) },
          ]} rows={WALLET_INBOUND.slice(0, 15)} />
        </Section>
      </>
    ),
    mapping: (
      <Section title="Field mapping" sub={`How Arenametrix fields arrive in ${dest.name}. Read-only here — change it when you create or edit a sync.`}>
        <SimpleTable columns={[
          { key: 'ax', label: 'In Arenametrix', render: (m) => <span style={{ ...TY.bodyMdBold, color: DS.textStrong }}>{m.ax}</span> },
          { key: 'arrow', label: '', render: () => <Ico.ArrowRight s={16} c={DS.textMuted} /> },
          { key: 'target', label: `In ${dest.name}` },
          { key: 'note', label: '', wrap: true, render: (m) => (m.note ? <span style={{ color: DS.feedbackWarning }}>{m.note}</span> : '') },
        ]} rows={dest.fieldMapping.map((m, i) => ({ ...m, id: i }))} />
      </Section>
    ),
    history: (
      <Section title="History" sub="Every send, with what was skipped and why.">
        <SimpleTable columns={historyCols} rows={runs.slice(0, 40)} />
      </Section>
    ),
  };

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48, fontFamily: DS.ff }}>
      <Link to="/destinations" style={{ ...TY.labelLg, color: DS.brandOnSurface, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <Ico.ArrowLeftSmall s={16} c={DS.brandOnSurface} /> Destinations
      </Link>
      <PageHeader
        title={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}><DestLogo dest={dest} size={32} />{dest.name}<DestStatus status={dest.status} /></span>}
        description={`${dest.providerAccount} · ${dest.category}${twoWay ? ' · sends and receives' : ''}`}
        actions={(
          <>
            <Btn type="Secondary" onClick={() => { toggleDestination(dest.id); notify(dest.status === 'paused' ? `${dest.name} resumed` : `${dest.name} paused — no sends until you resume`); }}>
              {dest.status === 'paused' ? 'Resume' : 'Pause'}
            </Btn>
            <Btn type="Secondary" iconLeft={<Ico.Settings s={16} />} onClick={() => setSettings(true)}>Settings</Btn>
          </>
        )} />
      {dest.status === 'needs_attention' && dest.attention && <Note tone="error">{dest.attention}</Note>}
      <Tabs value={tab} onChange={setTab} tabs={tabs} divider />
      {content[tab]}

      {wizard && (
        <SyncWizard dest={dest} preset={wizard.preset} onClose={() => setWizard(null)} onCreate={createSync}
          onWalletMessage={(preset) => { setWizard(null); setComposer({ preset }); }} />
      )}
      {composer && <WalletComposer dest={dest} preset={composer.preset} onClose={() => setComposer(null)} onSend={sendPush} />}
      {settings && (
        <Modal open variant="center" size="md" onClose={() => setSettings(false)} title={`${dest.name} settings`} subtitle="Technical connection details"
          footer={<><span style={{ flex: 1 }} /><Btn type="Secondary" onClick={() => setSettings(false)}>Close</Btn></>}>
          <div style={{ padding: 20 }}>
            <SimpleTable columns={[{ key: 'k', label: 'Setting' }, { key: 'v', label: 'Value', wrap: true }]} rows={[
              { id: 1, k: 'Account', v: dest.providerAccount },
              { id: 2, k: 'Connection', v: 'API key · last checked 2 h ago' },
              { id: 3, k: 'Endpoint', v: `https://api.${dest.id}.example/v3` },
              { id: 4, k: 'Consent channel', v: dest.consentChannel ?? '—' },
              ...(twoWay ? [{ id: 5, k: 'Inbound webhook', v: 'Pass installed / uninstalled → stored as ticket_params (wallet_pass_status, wallet_installed_at)' }] : []),
            ]} />
          </div>
        </Modal>
      )}
      <Toast toast={toast} />
    </div>
  );
}
