/**
 * Pro Pack AI dashboarding offer (working name): Lot 1.
 *
 * Spec: specs/pro-pack-ai-dashboarding/lot-1/pro-pack-ai-dashboarding-lot-1-llm.md
 *
 * Two views in one page: the dashboards list (ready-made + mine & shared) and
 * one dashboard (filters, Compare, tile grid, Ask, save, share). Mock data,
 * example client "Demo Events". Where the offer sits in the AX menu is not
 * decided; here it is a sidebar entry like every other prototype.
 *
 * Not a replacement of Insights: an extra Pro offer that replaces Looker.
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import PageHeader from '../../components/PageHeader';
import { Btn } from '../../components/Btn';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import { Field } from '../../components/Field';
import Card from '../../components/Card';
import Toast from '../../components/Toast';
import StatePreview from '../../components/StatePreview';
import { Toggle } from '../../components/Controls';
import { Badge, Avatar } from '../../components/Tag';
import { EmptyState, ErrorState } from '../../components/Feedback';
import Tile, { TileBody, TileSkeleton } from './Tile';
import AskPanel, { HowCalculated } from './AskPanel';
import {
  ACCOUNT, DATA_AS_OF, EVENTS, PERIODS, AUDIENCES, COMPARE, COLLEAGUES,
  TILES, READY_MADE, INITIAL_MINE,
} from './mockData';

const labelOf = (list, v) => list.find((o) => o.value === v)?.label ?? v;

function DashboardCard({ d, onOpen, kind }) {
  return (
    <div onClick={() => onOpen(d)} style={{ cursor: 'pointer' }}>
      <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, height: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Ico.Chart s={18} c={DS.brandOnSurface} />
          <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong, flex: 1 }}>{d.name}</span>
          {d.looker && <Badge tone="success">Same as Looker</Badge>}
        </div>
        <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>
          {kind === 'ready' ? d.desc : `By ${d.owner}${d.shared ? ` · shared with ${d.shared}` : ''}`}
        </span>
        <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>{d.tiles.length} tiles</span>
      </Card>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span style={{ ...TY.titleMd, fontFamily: DS.ff, color: DS.textStrong }}>{title}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>{children}</div>
    </div>
  );
}

export default function ProPackDashboards() {
  const [state, setState] = React.useState('ready');
  const [mine, setMine] = React.useState(INITIAL_MINE);
  const [open, setOpen] = React.useState(null); // { id, name, tiles: [tile], ready, compare }
  const [filters, setFilters] = React.useState({ event: 'sf26', period: 'sale', audience: 'all', paid: true });
  const [askOpen, setAskOpen] = React.useState(false);
  const [detail, setDetail] = React.useState(null);
  const [highlight, setHighlight] = React.useState(null);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [saveName, setSaveName] = React.useState('');
  const [shareOpen, setShareOpen] = React.useState(false);
  const [access, setAccess] = React.useState({});
  const [toast, setToast] = React.useState(null);
  const [dirty, setDirty] = React.useState(false);

  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  const openDashboard = (d, ready) => {
    setOpen({ id: d.id, name: d.name, ready, compare: d.defaultCompare ?? 'none', tiles: d.tiles.map((t) => (typeof t === 'string' ? TILES[t] : t)) });
    setDirty(false);
  };
  const newDashboard = () => { setOpen({ id: 'new', name: 'New dashboard', ready: false, compare: 'none', tiles: [] }); setDirty(true); };

  const keepTile = (tile) => {
    setOpen((o) => ({ ...o, tiles: [...o.tiles, tile] }));
    setAskOpen(false);
    setDirty(true);
    setHighlight(tile.id);
    setTimeout(() => setHighlight(null), 1800);
    notify('Tile kept on the dashboard');
  };

  const changeViz = (id, viz) => {
    setOpen((o) => ({ ...o, tiles: o.tiles.map((t) => (t.id === id ? { ...t, viz } : t)) }));
    setDirty(true);
  };

  const save = () => {
    const d = { id: `m${Date.now()}`, name: saveName.trim(), owner: 'You', shared: 0, tiles: open.tiles, defaultCompare: open.compare };
    setMine((m) => [...m, d]);
    setOpen((o) => ({ ...o, id: d.id, name: d.name, ready: false }));
    setSaveOpen(false); setSaveName(''); setDirty(false);
    notify(`Saved as "${d.name}". It refreshes daily, no AI used to show it.`);
  };

  /* ── List view ─────────────────────────────────────────────────────────── */
  if (!open) {
    let body;
    if (state === 'loading') {
      body = <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>{[1, 2, 3].map((i) => <TileSkeleton key={i} />)}</div>;
    } else if (state === 'error') {
      body = <Card style={{ padding: 8 }}><ErrorState title="Couldn't load your dashboards." sub="Something went wrong on our side." onRetry={() => setState('ready')} /></Card>;
    } else {
      body = (
        <>
          <Section title="Ready-made">
            {READY_MADE.map((d) => <DashboardCard key={d.id} d={d} kind="ready" onOpen={(x) => openDashboard(x, true)} />)}
          </Section>
          <Section title="Mine & shared">
            {state === 'empty'
              ? <Card style={{ padding: 8, gridColumn: '1 / -1' }}><EmptyState icon={<Ico.Chart s={24} c={DS.textSecondary} />} title="No dashboards of your own yet." sub="Start from a ready-made one, or ask for your first tile." /></Card>
              : mine.map((d) => <DashboardCard key={d.id} d={d} kind="mine" onOpen={(x) => openDashboard(x, false)} />)}
          </Section>
        </>
      );
    }
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 24, fontFamily: DS.ff }}>
        <StatePreview groups={[{ label: 'State', value: state, onChange: setState, options: ['ready', 'loading', 'empty', 'error'] }]} />
        <PageHeader title="Dashboards" description={`${ACCOUNT.name} · Pro Pack (working name) · build your own dashboards by asking`}
          actions={<Btn type="Primary" iconLeft={<Ico.Plus s={16} c={DS.textInverse} />} onClick={newDashboard}>New dashboard</Btn>} />
        {body}
        <Toast toast={toast} />
      </div>
    );
  }

  /* ── Dashboard view ────────────────────────────────────────────────────── */
  const extra = [
    `Event: ${labelOf(EVENTS, filters.event)}`,
    `Period: ${labelOf(PERIODS, filters.period)}`,
    `Audience: ${labelOf(AUDIENCES, filters.audience)}`,
    filters.paid ? 'Paid tickets only' : 'Paid and free tickets',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 24, fontFamily: DS.ff }}>
      <StatePreview groups={[{ label: 'State', value: state, onChange: setState, options: ['ready', 'loading', 'empty', 'error'] }]} />
      <div>
        <Btn type="Ghost" size="Sm" iconLeft={<Ico.ArrowLeftSmall s={16} />} onClick={() => setOpen(null)}>All dashboards</Btn>
      </div>
      <PageHeader title={open.name}
        description={`Data as of ${DATA_AS_OF} · refreshes daily, no AI used to show this dashboard`}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn type="Secondary" iconLeft={<Ico.Share s={16} />} disabled={open.ready || open.id === 'new'} onClick={() => setShareOpen(true)}>Share</Btn>
            {(dirty || open.ready) && <Btn type="Secondary" iconLeft={<Ico.Save s={16} />} disabled={open.tiles.length === 0} onClick={() => setSaveOpen(true)}>Save as my dashboard</Btn>}
            <Btn type="Primary" iconLeft={<Ico.AIicon s={16} c={DS.textInverse} />} onClick={() => setAskOpen(true)}>Ask for a tile</Btn>
          </div>
        } />

      <Card style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
        <Select label="Event" value={filters.event} options={EVENTS} width={240} onChange={(v) => setFilters((f) => ({ ...f, event: v }))} />
        <Select label="Period" value={filters.period} options={PERIODS} width={170} onChange={(v) => setFilters((f) => ({ ...f, period: v }))} />
        <Select label="Audience" value={filters.audience} options={AUDIENCES} width={210} onChange={(v) => setFilters((f) => ({ ...f, audience: v }))} />
        <Select label="Compare with" value={open.compare} options={COMPARE} width={210} onChange={(v) => setOpen((o) => ({ ...o, compare: v }))} />
        <div style={{ paddingBottom: 8 }}><Toggle on={filters.paid} onChange={(v) => setFilters((f) => ({ ...f, paid: v }))} label="Paid tickets only" /></div>
      </Card>

      {state === 'loading' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>{[1, 2, 3, 4, 5, 6].map((i) => <TileSkeleton key={i} />)}</div>}
      {state === 'error' && <Card style={{ padding: 8 }}><ErrorState title="Couldn't load this dashboard." sub="Something went wrong on our side." onRetry={() => setState('ready')} /></Card>}
      {state !== 'loading' && state !== 'error' && (open.tiles.length === 0 || state === 'empty') && (
        <Card style={{ padding: 8 }}>
          <EmptyState icon={<Ico.AIicon s={24} c={DS.textSecondary} />} title="No tiles yet. Ask for your first tile."
            sub="Ask in your own words, for example: tickets per week against last edition."
            cta={<Btn type="Primary" onClick={() => setAskOpen(true)}>Ask for a tile</Btn>} />
        </Card>
      )}
      {state === 'ready' && open.tiles.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridAutoFlow: 'dense', gap: 16 }}>
          {open.tiles.map((t) => <Tile key={t.id} tile={t} compare={open.compare} highlight={highlight === t.id} onDetail={setDetail} onVizChange={changeViz} />)}
        </div>
      )}

      <AskPanel open={askOpen} onClose={() => setAskOpen(false)} onKeep={keepTile} compare={open.compare} />

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title} subtitle="How this tile is calculated" width={480}>
        {detail && (
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card style={{ padding: 16 }}><TileBody tile={detail} compare={open.compare} /></Card>
            <HowCalculated calc={detail.calc} extra={extra} />
            <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>
              Lot 2: see the people behind this number, and turn them into a segment for a campaign.
            </span>
          </div>
        )}
      </Modal>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} variant="center" title="Save as my dashboard" width={420}
        footer={<><span style={{ flex: 1 }} /><Btn type="Secondary" onClick={() => setSaveOpen(false)}>Cancel</Btn>
          <Btn type="Primary" disabled={!saveName.trim()} onClick={save}>Save</Btn></>}>
        <div style={{ padding: 20 }}><Field label="Dashboard name" value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="e.g. Summer Festival weekly check" /></div>
      </Modal>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share dashboard" subtitle="Only people in your Arenametrix account. No public links." width={460}
        footer={<><span style={{ flex: 1 }} /><Btn type="Secondary" onClick={() => setShareOpen(false)}>Cancel</Btn>
          <Btn type="Primary" onClick={() => { setShareOpen(false); notify('Dashboard shared'); }}>Share</Btn></>}>
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {COLLEAGUES.map((c) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar name={c.name} size={32} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong }}>{c.name}</span>
                <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>{c.role}</span>
              </div>
              <Select value={access[c.id] ?? 'none'} width={150}
                options={[{ value: 'none', label: 'No access' }, { value: 'view', label: 'Can view' }, { value: 'edit', label: 'Can edit' }]}
                onChange={(v) => setAccess((a) => ({ ...a, [c.id]: v }))} />
            </div>
          ))}
        </div>
      </Modal>

      <Toast toast={toast} />
    </div>
  );
}
