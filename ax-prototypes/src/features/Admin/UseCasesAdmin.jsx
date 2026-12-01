/**
 * AX Prototypes — Segmentation use cases (Admin · Data model & configuration)
 *
 * Internal back-office (product, CS, ops). Manages the use cases: pre-saved
 * segments offered as ready-made examples in the tenant's segmentation engine.
 * Clicking one there pre-fills the builder with its criteria.
 *
 *   Admin    a prototype state in the floating state switcher (not a page
 *            control): Public — the Arenametrix library, offered per market;
 *            Tenant — use cases that belong to the tenant in the admin header.
 *   Markets  (Public only) checkbox chips with a count each + Check all.
 *            Several can be ticked; none ticked shows every use case.
 *   List     the shared DS Table: toolbar (count + search), then use case
 *            (title/description cell), objects and markets (tags), criteria
 *            (readable summary), usage (number), enabled (switch — immediate, no
 *            Save step), actions (Edit + ⋯ duplicate / move up / down).
 *            Disabled rows are dimmed — hidden from tenants, kept.
 *
 * "New use case" is the page's one Primary, in the PageHeader. Create and edit
 * open the editor page (UseCaseEditor), where the criteria are built with the
 * Contacts segmentation engine or pasted as JSON.
 */
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import PageHeader from '../../components/PageHeader';
import { Btn } from '../../components/Btn';
import IconBtn from '../../components/Iconbtn';
import Table from '../../components/Table';
import Tooltip from '../../components/Tooltip';
import { ActionMenu } from '../../components/ActionMenu';
import Toast from '../../components/Toast';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState, ErrorState } from '../../components/Feedback';
import { StatePreview } from '../../components/StatePreview';
import MarketFilter from './MarketFilter';
import {
  MARKETS, CURRENT_TENANT, objectLabel, describeSegment, segmentObjects,
  useUseCases, updateUseCases,
} from './useCasesAdminMock';

const nf = new Intl.NumberFormat('en-GB');

/* ════════════════════════════ Cells ════════════════════════════ */

// One badge for a use case's reach: All markets · the names (≤ 2) · "N markets".
function marketsTag(markets) {
  if (markets.length === MARKETS.length) return 'All markets';
  return markets.length <= 2 ? markets.join(' · ') : `${markets.length} markets`;
}

// Criteria in words, ellipsed — the full text is in the native tooltip.
function CriteriaText({ uc }) {
  const text = describeSegment(uc.segment);
  return (
    <span title={text} style={{
      ...TY.bodySm, fontFamily: DS.ff, color: DS.textDefault, display: 'block', maxWidth: '100%',
      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    }}>
      {text}
    </span>
  );
}

function ListSkeleton() {
  return (
    <div style={{
      background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusXl,
      boxShadow: DS.shadowSm, padding: '12px 24px 16px', display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <Skeleton w={280} h={36} r={8} />
      {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} w="100%" h={40} r={6} />)}
    </div>
  );
}

/* ════════════════════════════ Page ════════════════════════════ */

export default function UseCasesAdmin() {
  const navigate = useNavigate();
  const location = useLocation();
  const items = useUseCases();

  const [pageState, setPageState] = React.useState('ready');
  const [scope, setScope] = React.useState(location.state?.scope ?? 'public');
  const [markets, setMarkets] = React.useState([]);
  const [query, setQuery] = React.useState('');
  const [toast, setToast] = React.useState(null);

  const flash = React.useCallback((msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); }, []);

  // A save on the editor page comes back with its confirmation.
  React.useEffect(() => {
    if (location.state?.toast) {
      flash(location.state.toast);
      navigate(location.pathname, { replace: true, state: { scope: location.state.scope } });
    }
  }, [location.state, location.pathname, navigate, flash]);

  const inScope = items.filter((u) => u.scope === scope);
  const counts = React.useMemo(() => {
    const c = {};
    MARKETS.forEach((m) => { c[m] = items.filter((u) => u.scope === 'public' && u.markets.includes(m)).length; });
    return c;
  }, [items]);

  // No market ticked = every use case. Several ticked = any of them.
  const q = query.trim().toLowerCase();
  const shown = inScope
    .filter((u) => scope !== 'public' || markets.length === 0 || u.markets.some((m) => markets.includes(m)))
    .filter((u) => !q || `${u.name} ${u.description}`.toLowerCase().includes(q));
  const enabledCount = shown.filter((u) => u.enabled).length;

  const toggle = (uc) => {
    updateUseCases((xs) => xs.map((u) => (u.id === uc.id ? { ...u, enabled: !u.enabled } : u)));
    flash(uc.enabled ? `“${uc.name}” disabled — hidden from tenants` : `“${uc.name}” enabled`);
  };

  // Moves within the shown list: swaps with the neighbour visible in this filter.
  const move = (uc, dir) => {
    const i = shown.findIndex((u) => u.id === uc.id);
    const other = shown[i + dir];
    if (!other) return;
    updateUseCases((xs) => {
      const a = xs.findIndex((u) => u.id === uc.id);
      const b = xs.findIndex((u) => u.id === other.id);
      const next = [...xs];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
  };

  const create = () => navigate('/admin/use-cases/new', { state: { scope, markets } });
  const edit = (u) => navigate(`/admin/use-cases/edit?id=${u.id}`);
  const duplicate = (u) => navigate('/admin/use-cases/new', { state: { duplicateOf: u.id } });

  const columns = [
    { key: 'name', label: 'Use case', type: 'titleDescription' },
    { key: 'objects', label: 'Objects', type: 'tags', width: 170 },
    ...(scope === 'public' ? [{ key: 'markets', label: 'Markets', type: 'tags', width: 140 }] : []),
    { key: 'criteria', label: 'Criteria', width: 260 },
    { key: 'usage', label: 'Usage', type: 'number', width: 96 },
    { key: 'enabled', label: 'Enabled', type: 'switch', width: 104, onToggle: (u) => toggle(u) },
  ];
  const cell = (u, key) => {
    if (key === 'name') return { title: u.name, description: u.description };
    if (key === 'objects') {
      const objs = segmentObjects(u.segment);
      return objs.length > 1
        ? [{ label: objectLabel(objs[0]), tone: 'primary' }, { label: `+${objs.length - 1}`, tone: 'primary' }]
        : objs.map((o) => ({ label: objectLabel(o), tone: 'primary' }));
    }
    if (key === 'markets') return [{ label: marketsTag(u.markets), tone: 'neutral' }];
    if (key === 'criteria') return <CriteriaText uc={u} />;
    if (key === 'usage') return u.usage ? `${nf.format(u.usage)}×` : 'never';
    if (key === 'enabled') return u.enabled;
    return null;
  };
  const rowActions = (u) => {
    const i = shown.findIndex((x) => x.id === u.id);
    return (
      <>
        <Tooltip label="Edit">
          <IconBtn kind="Outline" size="Sm" aria-label={`Edit ${u.name}`} icon={<Ico.Edit s={16} c={DS.actionPrimary} />}
                   onClick={() => edit(u)} />
        </Tooltip>
        <ActionMenu items={[
          { label: 'Duplicate', icon: <Ico.Copy />, onClick: () => duplicate(u) },
          { label: 'Move up', icon: <Ico.ArrowUpSmall />, onClick: () => move(u, -1), disabled: i === 0 },
          { label: 'Move down', icon: <Ico.ArrowDownSmall />, onClick: () => move(u, 1), disabled: i === shown.length - 1 },
        ]} />
      </>
    );
  };

  function renderList() {
    if (pageState === 'loading') return <ListSkeleton />;
    if (pageState === 'error') {
      return <ErrorState title="Couldn't load the use cases." sub="Try again in a few minutes." />;
    }
    return (
      <Table
        columns={columns}
        rows={shown}
        rowId={(u) => u.id}
        cell={cell}
        actions={rowActions}
        actionsWidth={112}
        // A disabled use case is hidden from tenants but kept: dimmed, still editable.
        rowStyle={(u) => (u.enabled ? undefined : { opacity: 0.55 })}
        toolbar={{
          search: query,
          onSearchChange: setQuery,
          searchPlaceholder: 'Search a use case',
          leftExtra: (
            <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault, whiteSpace: 'nowrap' }}>
              {shown.length} of {inScope.length} use cases shown · {enabledCount} enabled
            </span>
          ),
        }}
        emptyState={(
          <div style={{ padding: '24px 24px 32px' }}>
            <EmptyState
              icon={<Ico.Filter s={28} c={DS.textSecondary} />}
              title={q ? 'No use case matches your search'
                : scope === 'tenant' ? `${CURRENT_TENANT} has no use cases of its own`
                : 'No use cases for these markets yet'}
              sub={q ? 'Try another name, or clear the search.'
                : scope === 'tenant' ? 'It only sees the public use cases of its market.'
                : 'Tenants in these markets see no examples in the segmentation engine.'}
              cta={null}
            />
          </div>
        )}
      />
    );
  }

  return (
    <div style={{ minHeight: '100%', fontFamily: DS.ff, display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <PageHeader
        title="Segmentation use cases"
        description="Pre-saved segments shown as examples in the segmentation engine — clicking one fills the builder with its criteria. Order here is the order tenants see."
        actions={<Btn type="Primary" iconLeft={<Ico.Plus />} onClick={create}>New use case</Btn>}
      />

      {scope === 'public' && <MarketFilter markets={MARKETS} value={markets} onChange={setMarkets} counts={counts} />}
      {renderList()}

      <Toast toast={toast} />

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
          label: 'Admin',
          value: scope,
          onChange: (s) => { setScope(s); setQuery(''); },
          options: [
            { id: 'public', label: 'Public' },
            { id: 'tenant', label: 'Tenant' },
          ],
        },
      ]} />
    </div>
  );
}
