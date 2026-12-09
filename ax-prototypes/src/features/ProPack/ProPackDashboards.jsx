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
import { Checkbox } from '../../components/Controls';
import { ActionMenu } from '../../components/ActionMenu';
import { Badge, Avatar } from '../../components/Tag';
import { EmptyState, ErrorState } from '../../components/Feedback';
import Tile, { TileBody, TileSkeleton } from './Tile';
import AskPanel, { HowCalculated } from './AskPanel';
import {
  ACCOUNT, DATA_AS_OF, COMPARE, COLLEAGUES,
  TILES, READY_MADE, INITIAL_MINE,
} from './mockData';
import { DEFAULT_FILTERS } from './lookerDashboards';

const countTiles = (tiles) => tiles.filter((t) => (typeof t === 'string' ? TILES[t] : t)?.shape !== 'section').length;
const FAMILIES = [...new Set(READY_MADE.map((d) => d.family))];
const VISIBLE_FILTERS = 5;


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
        <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>
          {countTiles(d.tiles)} tiles{d.clients ? ` · in Looker: used by ${d.clients} Fanalists clients, ${d.lookerTiles} tiles` : ''}
        </span>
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
  const [filters, setFilters] = React.useState({});
  const [moreFilters, setMoreFilters] = React.useState(false);
  const [schedOpen, setSchedOpen] = React.useState(false);
  const [sched, setSched] = React.useState({ to: { u1: true }, freq: 'Every Monday', time: '08:00', format: 'PDF' });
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
    const fl = d.filters ?? DEFAULT_FILTERS;
    setOpen({ id: d.id, name: d.name, ready, filterDefs: fl, compare: d.defaultCompare ?? 'none', tiles: d.tiles.map((t) => (typeof t === 'string' ? TILES[t] : t)) });
    setFilters(Object.fromEntries(fl.map((f) => [f.id, f.def])));
    setMoreFilters(false);
    setDirty(false);
  };
  const newDashboard = () => { setOpen({ id: 'new', name: 'New dashboard', ready: false, filterDefs: DEFAULT_FILTERS, compare: 'none', tiles: [] }); setFilters(Object.fromEntries(DEFAULT_FILTERS.map((f) => [f.id, f.def]))); setDirty(true); };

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
    const d = { id: `m${Date.now()}`, name: saveName.trim(), owner: 'You', shared: 0, tiles: open.tiles, filters: open.filterDefs, defaultCompare: open.compare };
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
          <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, marginBottom: -12 }}>
            Ready-made dashboards follow the seven most used Looker dashboards: same figures, same structure, same filters.
          </span>
          {FAMILIES.map((fam) => (
            <Section key={fam} title={`Ready-made: ${fam.toLowerCase()}`}>
              {READY_MADE.filter((d) => d.family === fam).map((d) => <DashboardCard key={d.id} d={d} kind="ready" onOpen={(x) => openDashboard(x, true)} />)}
            </Section>
          ))}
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
  const defs = open.filterDefs ?? DEFAULT_FILTERS;
  const extra = defs.filter((f) => filters[f.id] && filters[f.id] !== f.def || f.id === 'orderDate' || f.id === 'paid').map((f) => `${f.label}: ${filters[f.id]}`);
  const shownDefs = moreFilters ? defs : defs.slice(0, VISIBLE_FILTERS);
  const changed = defs.filter((f) => filters[f.id] !== f.def).length;
  const recipients = COLLEAGUES.filter((c) => sched.to[c.id]);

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
            <ActionMenu label="Download" width={240} items={[
              { label: 'Dashboard as PDF', icon: <Ico.Download s={16} c={DS.textSecondary} />, onClick: () => notify('Dashboard downloaded as PDF, with the filters shown') },
              { label: 'All tiles as CSV (zip)', icon: <Ico.Export s={16} c={DS.textSecondary} />, onClick: () => notify('All tiles downloaded as CSV') },
            ]} />
            <Btn type="Secondary" iconLeft={<Ico.Mail s={16} />} disabled={open.tiles.length === 0} onClick={() => setSchedOpen(true)}>Schedule delivery</Btn>
            <Btn type="Secondary" iconLeft={<Ico.Share s={16} />} disabled={open.ready || open.id === 'new'} onClick={() => setShareOpen(true)}>Share</Btn>
            {(dirty || open.ready) && <Btn type="Secondary" iconLeft={<Ico.Save s={16} />} disabled={open.tiles.length === 0} onClick={() => setSaveOpen(true)}>Save as my dashboard</Btn>}
            <Btn type="Primary" iconLeft={<Ico.AIicon s={16} c={DS.textInverse} />} onClick={() => setAskOpen(true)}>Ask for a tile</Btn>
          </div>
        } />

      <Card style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
        {shownDefs.map((f) => (
          <Select key={f.id} label={f.label} value={filters[f.id] ?? f.def} options={f.options} width={190} onChange={(v) => setFilters((x) => ({ ...x, [f.id]: v }))} />
        ))}
        <Select label="Compare with" value={open.compare} options={COMPARE} width={190} onChange={(v) => setOpen((o) => ({ ...o, compare: v }))} />
        {defs.length > VISIBLE_FILTERS && (
          <div style={{ paddingBottom: 2 }}>
            <Btn type="Ghost" size="Sm" iconLeft={<Ico.Filter s={16} />} onClick={() => setMoreFilters((m) => !m)}>
              {moreFilters ? 'Fewer filters' : `More filters (${defs.length - VISIBLE_FILTERS})`}
            </Btn>
          </div>
        )}
        {changed > 0 && (
          <div style={{ paddingBottom: 2 }}>
            <Btn type="Ghost" size="Sm" onClick={() => setFilters(Object.fromEntries(defs.map((f) => [f.id, f.def])))}>Reset filters ({changed})</Btn>
          </div>
        )}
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridAutoFlow: 'dense', gap: 16 }}>
          {open.tiles.map((t) => <Tile key={t.id} tile={t} compare={open.compare} highlight={highlight === t.id} onDetail={setDetail} onVizChange={changeViz}
            onDownload={(tile, fmt) => notify(`"${tile.title}" downloaded as ${fmt}`)} />)}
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

      <Modal open={schedOpen} onClose={() => setSchedOpen(false)} title="Schedule delivery" subtitle="Send this dashboard by email on a fixed moment, with the filters as they are now." width={460}
        footer={<><span style={{ flex: 1 }} /><Btn type="Secondary" onClick={() => setSchedOpen(false)}>Cancel</Btn>
          <Btn type="Primary" disabled={!recipients.length} onClick={() => { setSchedOpen(false); notify(`Delivery scheduled: ${sched.freq.toLowerCase()} at ${sched.time}, ${sched.format}, to ${recipients.length} ${recipients.length === 1 ? 'person' : 'people'}`); }}>Schedule</Btn></>}>
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>Send to</span>
            {COLLEAGUES.map((c) => <Checkbox key={c.id} checked={!!sched.to[c.id]} label={`${c.name} (${c.role})`} onChange={(v) => setSched((s) => ({ ...s, to: { ...s.to, [c.id]: v } }))} />)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <Select label="How often" value={sched.freq} options={['Every day', 'Every Monday', 'First day of the month'].map((x) => ({ value: x, label: x }))} onChange={(v) => setSched((s) => ({ ...s, freq: v }))} />
            <Select label="Time" value={sched.time} options={['07:00', '08:00', '12:00', '17:00'].map((x) => ({ value: x, label: x }))} onChange={(v) => setSched((s) => ({ ...s, time: v }))} />
            <Select label="Format" value={sched.format} options={['PDF', 'CSV (zip)', 'Excel'].map((x) => ({ value: x, label: x }))} onChange={(v) => setSched((s) => ({ ...s, format: v }))} />
          </div>
          <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>Only people in your Arenametrix account. The data is that of the morning's refresh.</span>
        </div>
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
