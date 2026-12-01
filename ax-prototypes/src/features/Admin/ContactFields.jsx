/**
 * AX Prototypes — Contact fields / Field referential (Admin · B2C Admin)
 * Route: /admin/b2c/contact-fields — reproduces the B2C fields admin in DEV.
 *
 * Admin (a StatePreview state, as on Segmentation use cases):
 *   Public  "Field referential" — the Arenametrix catalogue of fields offered
 *           to clients, by entity and market. Market filter chips; columns
 *           Field · Definition · Markets · Mandatory · Type · Section ·
 *           Table (+ column position) · Required (locked on the identifying
 *           field) · Values (select options: value + label, ordered,
 *           edited in a modal). Header: Manage groups, Create a referential
 *           (not prototyped); toolbar: Load from XLSX
 *           (dropzone placeholder), Add a field.
 *   Tenant  "Contact fields" — the tenant's market only. Columns Field ·
 *           Definition · Type · Activated · Section · Table · Required ·
 *           Brevo sync. Header: creation drawer and table previews (Contact
 *           tab only, the tenant's activated fields) + Add a group.
 *
 *   Tabs     Contact · Ticket · Representation · Product · Purchase — one field
 *            catalogue per object
 *   Groups   the field groups are the six segmentation objects of the data
 *            model (All purchases, Contacts, Ticketing, E-commerce,
 *            Registrations, Subscription). A field can belong to several.
 *            Tenant: Add a group (PageHeader) lists the groups that still add
 *            fields.
 *            Group column = badges; public opens "Groups of …" (checkbox
 *            chips, as Markets). Public: Manage groups (PageHeader) maps
 *            the fields of each group, across tabs; tenant: adding a group
 *            switches all its fields on, on every tab. Both → Save.
 *   List     the shared DS Table, in five collapsible groups by where a
 *            field comes from (see contactFieldsMock): Entity fields ·
 *            Mandatory fields · Market fields · Sub-market fields · Optional
 *            fields, all markets. Activated is a switch, not a group.
 *   Toolbar  search + count on the left; Load from XLSX + Add a field
 *            (public) and Save on the right — as in DEV, for both admins.
 *   Save     changes are a draft until Save — as in DEV.
 *
 * Pencil (both admins): a popover with the label in every language
 * (FR · EN · DE · ES · IT · PT · NL) + Confirm — nothing else is edited there.
 *
 * Entity and mandatory fields: their Activated switch is locked on.
 */
import React from 'react';
import { createPortal } from 'react-dom';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import PageHeader from '../../components/PageHeader';
import { Btn } from '../../components/Btn';
import IconBtn from '../../components/Iconbtn';
import Table from '../../components/Table';
import Tabs from '../../components/Tabs';
import Tooltip from '../../components/Tooltip';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import { Field, TextArea, SearchField } from '../../components/Field';
import MultiSelect from '../../components/MultiSelect';
import { Radio, Checkbox } from '../../components/Controls';
import { Placeholder } from '../../components/Placeholder';
import { Badge } from '../../components/Tag';
import Toast from '../../components/Toast';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState, ErrorState } from '../../components/Feedback';
import { StatePreview } from '../../components/StatePreview';
import { DrawerSection } from '../Contacts/ContactFormDrawer';
import { Note } from '../Loyalty/LoyaltyUI';
import MarketFilter from './MarketFilter';
import {
  FIELD_GROUPS, FIELD_MARKETS, FIELD_TYPES, SECTIONS, publishedFields, publishFields, groupOf, isLocked,
  inTenantMarket, marketCounts, compactTable, LANGS, SEG_OBJECTS, hasHistory, FILTER_CATEGORIES,
} from './contactFieldsMock';

const OBJECTS = {
  contact: { tab: 'Contact', noun: 'contact', table: 'Contacts' },
  ticket: { tab: 'Ticket', noun: 'ticket', table: 'Tickets' },
  representation: { tab: 'Representation', noun: 'representation', table: 'Representations' },
  product: { tab: 'Product', noun: 'product', table: 'Products' },
  purchase: { tab: 'Purchase', noun: 'purchase', table: 'Purchases' },
};

const clone = (x) => JSON.parse(JSON.stringify(x));
const isActive = (f) => isLocked(f) || f.activated;
const sectionLabel = (obj, s) => SECTIONS[obj].find((x) => x.id === s?.id)?.label;

// Keeps positions 1…n inside every section after a field moves in or out.
function compactSections(fields) {
  const next = fields.map((f) => ({ ...f }));
  const bySection = {};
  next.filter((f) => f.section).sort((a, b) => a.section.pos - b.section.pos)
    .forEach((f) => { (bySection[f.section.id] ??= []).push(f); });
  Object.values(bySection).forEach((list) => list.forEach((f, i) => { f.section = { ...f.section, pos: i + 1 }; }));
  return next;
}

/* ════════════════════════════ Cells ════════════════════════════ */

// Label + edit on the first line; key on the second — plus, for a tenant, the
// markets badge (under the label, where DEV has it to the right, so the label
// keeps the column's width at 1440px). The public view has a Markets column.
// A list of values as badges, as in DEV: the first one (primary), then "+N"
// (neutral) with the full list in the tooltip. `none` = what an empty or
// all-values list reads as ("All markets", "None") — a neutral badge.
function BadgeList({ values, none }) {
  if (!values.length) return <Badge tone="neutral">{none}</Badge>;
  return (
    <span title={values.join(', ')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
      <Badge tone="primary">{values[0]}</Badge>
      {values.length > 1 && <Badge tone="neutral">+{values.length - 1}</Badge>}
    </span>
  );
}
const marketValues = (f) => (f.submarket ? [f.submarket] : f.markets === 'all' ? [] : f.markets);

function FieldCell({ f, onEdit, showMarkets }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, maxWidth: '100%' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
        <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {f.label}
        </span>
        <span style={{ flexShrink: 0, display: 'flex' }}>
          <Tooltip label="Translate the label">
            {/* -4px: the 28px button must not make the 20px line taller */}
            <IconBtn style={{ margin: '-4px 0' }} kind="Ghost" size="Sm" aria-label={`Translate ${f.label}`}
                     icon={<Ico.Edit s={14} c={DS.actionPrimary} />} onClick={(e) => onEdit(f, e.currentTarget)} />
          </Tooltip>
        </span>
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
        <span style={{ ...TY.monoMd, fontFamily: DS.ffm, fontSize: 12, lineHeight: '16px', color: DS.textSecondary, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {f.key}
        </span>
        {showMarkets && f.origin !== 'entity' && <span style={{ flexShrink: 0, display: 'flex' }}><BadgeList values={marketValues(f)} none="All markets" /></span>}
      </span>
    </span>
  );
}

function Ellipsed({ children, muted }) {
  return (
    <span title={children || undefined} style={{
      ...TY.bodyMd, fontFamily: DS.ff, color: muted ? DS.textSecondary : DS.textDefault,
      display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    }}>
      {children || '—'}
    </span>
  );
}

// Section + position in the creation drawer, or Hidden — a Select with a
// text-like opener, so the column reads as values, not as a wall of inputs.
/* Not Contact: where a field is offered as a filter in the segmentation
   engine. Public picks the categories (Ticketing, Subscription…, one or
   several); the tenant sets the name its users see in each. Users only see
   that name: no section. */
const catLabel = (id) => FILTER_CATEGORIES.find((c) => c.id === id)?.label;
const filterEntries = (filters) => FILTER_CATEGORIES.filter((c) => filters?.[c.id] != null).map((c) => [c.id, filters[c.id]]);
const CATEGORY_NAMES = FILTER_CATEGORIES.map((c) => c.label);

// Public: the categories, as checkbox chips. A newly ticked one is named after the field.
function FilterChips({ value, onChange, fallback, label = 'Categories', info }) {
  return (
    <MarketFilter markets={CATEGORY_NAMES} label={label} info={info} value={filterEntries(value).map(([c]) => catLabel(c))}
      onChange={(names) => onChange(Object.fromEntries(FILTER_CATEGORIES.filter((c) => names.includes(c.label))
        .map((c) => [c.id, value[c.id] ?? fallback])))} />
  );
}

function FiltersModal({ field, tenant, onClose, onApply }) {
  const [filters, setFilters] = React.useState(field.filters ?? {});
  const label = { ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong };
  // An emptied name falls back to the field's label.
  const apply = () => onApply(Object.fromEntries(Object.entries(filters).map(([c, n]) => [c, n.trim() || field.label])));
  return (
    <Modal open onClose={onClose} variant="center" size="md" width={640} title="Segmentation Engine category"
      subtitle={tenant ? 'The name your users see in each segmentation category' : 'The segmentation categories it is offered in as a filter'}
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" onClick={apply}>Apply</Btn>
        </div>
      )}>
      <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={label}>Field</span>
          <span style={{ ...TY.monoMd, fontFamily: DS.ffm, color: DS.textDefault }}>{field.key}</span>
        </div>
        {tenant ? (
          <div style={{ display: 'grid', gridTemplateColumns: '180px minmax(0, 1fr)', alignItems: 'center', gap: '8px 16px' }}>
            <span style={label}>Category</span>
            <span style={label}>Displayed name</span>
            {filterEntries(filters).map(([c, n]) => (
              <React.Fragment key={c}>
                <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>{catLabel(c)}</span>
                <Field value={n} placeholder={field.label} onChange={(e) => setFilters({ ...filters, [c]: e.target.value })} />
              </React.Fragment>
            ))}
          </div>
        ) : (
          <FilterChips value={filters} onChange={setFilters} fallback={field.label} />
        )}
      </div>
    </Modal>
  );
}

// Public opens the categories; the tenant, the displayed names (hover shows them).
function FiltersCell({ f, onOpen, tenant }) {
  const entries = filterEntries(f.filters);
  const badges = (
    <span title={tenant ? entries.map(([c, n]) => `${catLabel(c)}: ${n}`).join('\n') : undefined} style={{ display: 'inline-flex', minWidth: 0 }}>
      <BadgeList values={entries.map(([c]) => catLabel(c))} none="Not a filter" />
    </span>
  );
  if (!onOpen) return badges;
  return (
    <Tooltip label={tenant ? 'Rename the filter' : 'Change the filter categories'}>
      <button type="button" onClick={() => onOpen(f)} aria-label={`Segmentation engine categories of ${f.label}`} style={{
        display: 'inline-flex', alignItems: 'center', height: 28, padding: '0 4px', marginLeft: -4, maxWidth: '100%',
        boxSizing: 'border-box', borderRadius: DS.radiusMd, cursor: 'pointer', border: 'none', background: 'transparent',
      }}>
        {badges}
      </button>
    </Tooltip>
  );
}

function SectionCell({ obj, f, onChange }) {
  // The section name ellipses; the #position never does.
  const name = f.section ? sectionLabel(obj, f.section) : 'Hidden';
  return (
    <Select
      portal
      minWidth={220}
      value={f.section?.id ?? 'hidden'}
      onChange={(v) => onChange(v === 'hidden' ? null : v)}
      options={[
        { value: 'hidden', label: 'Hidden' },
        ...SECTIONS[obj].map((s) => ({ value: s.id, label: s.label, group: 'Creation drawer section' })),
      ]}
      trigger={({ open, toggle }) => (
        <button type="button" onClick={toggle} style={{
          display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: 176, height: 28, padding: '0 6px',
          marginLeft: -6, boxSizing: 'border-box', borderRadius: DS.radiusMd, cursor: 'pointer',
          background: open ? DS.surfaceSubtle : 'transparent', border: 'none',
          ...TY.bodyMd, fontFamily: DS.ff, color: f.section ? DS.textDefault : DS.textSecondary,
        }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
          {f.section && <span style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>#{f.section.pos}</span>}
          {open ? <Ico.ArrowUpSmall s={16} c={DS.textSecondary} /> : <Ico.ArrowDownSmall s={16} c={DS.textSecondary} />}
        </button>
      )}
    />
  );
}

/* ════════════════════════════ Translations ════════════════════════════ */

// An input with a language code in front — as in DEV. No DS input has an
// addon yet: built from the Atoms/Input tokens.
function LangInput({ lang, value, onChange, autoFocus }) {
  const [focused, setFocused] = React.useState(false);
  return (
    <label style={{
      display: 'flex', alignItems: 'stretch', height: 36, boxSizing: 'border-box', overflow: 'hidden',
      borderRadius: DS.radiusLg, background: DS.surfaceCanvas, cursor: 'text',
      border: `1px solid ${focused ? DS.borderFocus : DS.borderField}`,
      transition: `border-color ${DS.durFast} ${DS.ease}`,
    }}>
      <span style={{
        width: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: DS.surfaceSubtle, borderRight: `1px solid ${DS.borderField}`,
        ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary,
      }}>
        {lang.toUpperCase()}
      </span>
      <input value={value} onChange={(e) => onChange(e.target.value)} autoFocus={autoFocus}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{
          flex: 1, minWidth: 0, border: 'none', outline: 'none', padding: '0 12px', background: 'transparent',
          ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault,
        }} />
    </label>
  );
}

const POP_W = 320;

// The pencil's popover: the field's label in every language. Public and
// tenant alike — the wording is the only thing edited from the list.
function TranslationsPopover({ field, anchor, onClose, onConfirm }) {
  const ref = React.useRef(null);
  const [labels, setLabels] = React.useState(() => Object.fromEntries(LANGS.map((l) => [l, field.labels?.[l] ?? ''])));
  const [pos, setPos] = React.useState(null);

  React.useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const h = ref.current?.offsetHeight ?? 480;
    const below = window.innerHeight - r.bottom - 8;
    const top = below >= h ? r.bottom + 4 : Math.max(8, r.top - h - 4);
    const left = Math.min(Math.max(8, r.left - 24), window.innerWidth - POP_W - 8);
    setPos({ top: top + window.scrollY, left: left + window.scrollX });
  }, [anchor]);

  React.useEffect(() => {
    const down = (e) => { if (!ref.current?.contains(e.target) && !anchor.contains(e.target)) onClose(); };
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [anchor, onClose]);

  const empty = !LANGS.some((l) => labels[l].trim());
  return createPortal(
    <div ref={ref} role="dialog" aria-label={`Translations of ${field.label}`} style={{
      position: 'absolute', zIndex: 9999, top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: POP_W,
      boxSizing: 'border-box', padding: 20, display: 'flex', flexDirection: 'column', gap: 8,
      background: DS.surfaceCanvas, border: `1px solid ${DS.borderDefault}`, borderRadius: DS.radiusXl,
      boxShadow: DS.shadowMd,
    }}>
      <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>Label</span>
      {LANGS.map((l, i) => (
        <LangInput key={l} lang={l} value={labels[l]} autoFocus={i === 0}
                   onChange={(v) => setLabels((x) => ({ ...x, [l]: v }))} />
      ))}
      <Btn type="Primary" disabled={empty} style={{ width: '100%', marginTop: 4 }}
           onClick={() => onConfirm(Object.fromEntries(LANGS.map((l) => [l, labels[l].trim()])))}>
        Confirm
      </Btn>
    </div>,
    document.body,
  );
}

/* ════════════════════════════ Add a field ════════════════════════════ */

const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

// Public only: a new field of the referential — as in DEV. The label in every
// language, the drawer section, table and markets are set at once; Groups is
// ours (the segmentation objects that use it, see the data model).
function AddFieldDrawer({ obj, fields, onClose, onApply }) {
  const [d, setD] = React.useState({
    key: '', labels: Object.fromEntries(LANGS.map((l) => [l, ''])), definition: '', type: 'string', section: 'hidden',
    required: false, table: false, history: false, filters: {}, mandatory: false, allMarkets: true, markets: [], objects: [],
  });
  const set = (p) => setD((x) => ({ ...x, ...p }));
  const taken = fields.some((f) => f.key === d.key);
  const valid = !!d.key && !taken && (d.allMarkets || d.markets.length > 0);

  const apply = () => {
    const labels = Object.fromEntries(LANGS.map((l) => [l, d.labels[l].trim()]));
    onApply({
      key: d.key, labels, label: labels.en || labels.fr || d.key, definition: d.definition.trim(), type: d.type,
      section: d.section === 'hidden' || hasHistory(obj) ? null : d.section, required: d.required,
      table: hasHistory(obj) ? false : d.table, history: hasHistory(obj) ? d.history : undefined,
      filters: hasHistory(obj) ? Object.fromEntries(Object.keys(d.filters).map((c) => [c, labels.en || labels.fr || d.key])) : undefined, mandatory: d.mandatory,
      markets: d.allMarkets ? 'all' : d.markets, objects: d.objects, values: d.type === 'select' ? [] : undefined,
    });
  };

  const label = { ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong };
  return (
    <Modal open onClose={onClose} variant="center" size="md" width={640} title="Add a field"
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled={!valid} onClick={apply}>Add</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '20px 24px 24px' }}>
        <Field label="Technical name" required value={d.key} placeholder="e.g. last_purchase_date"
               onChange={(e) => set({ key: slug(e.target.value) })}
               error={taken ? 'Another field already uses this name.' : null} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={label}>Label</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
            {LANGS.map((l) => (
              <LangInput key={l} lang={l} value={d.labels[l]} onChange={(v) => set({ labels: { ...d.labels, [l]: v } })} />
            ))}
          </div>
        </div>

        <TextArea label="Definition" rows={4} value={d.definition} onChange={(e) => set({ definition: e.target.value })}
                  placeholder="e.g. Technical description of the field used for AI mapping" />

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16 }}>
          <Select label="Type" required value={d.type} onChange={(type) => set({ type })}
                  options={FIELD_TYPES.map((t) => ({ value: t, label: t }))} />
          {!hasHistory(obj) && (
            <Select label="Creation modal section" value={d.section} onChange={(section) => set({ section })}
                    options={[{ value: 'hidden', label: 'Hidden' }, ...SECTIONS[obj].map((x) => ({ value: x.id, label: x.label }))]} />
          )}
        </div>
        {d.type === 'select' && <Note tone="info">Add its options from the Values column once the field is added.</Note>}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <Checkbox checked={d.required} onChange={(required) => set({ required })} label="Required" />
          {hasHistory(obj)
            ? <Checkbox checked={d.history} onChange={(history) => set({ history })} label="Show in purchase history" />
            : <Checkbox checked={d.table} onChange={(table) => set({ table })} label="Show in table" />}
          <Checkbox checked={d.mandatory} onChange={(mandatory) => set({ mandatory })} label="Mandatory for clients" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Radio name="markets" checked={d.allMarkets} onChange={() => set({ allMarkets: true })} label="All markets" />
          <Radio name="markets" checked={!d.allMarkets} onChange={() => set({ allMarkets: false })} label="Specific markets" />
          <MarketFilter markets={FIELD_MARKETS} value={d.markets} disabled={d.allMarkets}
                        onChange={(markets) => set({ markets })} />
        </div>


        {hasHistory(obj) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 20, borderTop: `1px solid ${DS.borderDivider}` }}>
            <GroupChips label="Filter group" value={d.objects} onChange={(objects) => set({ objects })}
              info={GROUP_INFO} />
            <FilterChips label="Segmentation Engine category" value={d.filters} onChange={(filters) => set({ filters })} fallback=""
              info={CATEGORY_INFO} />
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ════════════════════════════ Markets ════════════════════════════ */

// Public: the markets a field is offered to — opened from its Markets cell,
// as in DEV. Changes go to the draft, saved with the page's Save.
function MarketsModal({ field, onClose, onApply }) {
  const [all, setAll] = React.useState(field.markets === 'all');
  const [markets, setMarkets] = React.useState(Array.isArray(field.markets) ? field.markets : []);
  return (
    <Modal open onClose={onClose} variant="center" size="md" width={640} title={`Markets of ${field.label}`}
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled={!all && markets.length === 0}
               onClick={() => onApply(all ? 'all' : FIELD_MARKETS.filter((m) => markets.includes(m)))}>Apply</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px 24px' }}>
        <Radio name="field-markets" checked={all} onChange={() => setAll(true)} label="All markets" />
        <Radio name="field-markets" checked={!all} onChange={() => setAll(false)} label="Specific markets" />
        <MarketFilter markets={FIELD_MARKETS} value={markets} disabled={all} onChange={setMarkets} />
      </div>
    </Modal>
  );
}

// The Markets cell: its badges, a button that opens MarketsModal (public,
// fields that are not entity fields).
function MarketsCell({ f, onOpen }) {
  const badges = <BadgeList values={marketValues(f)} none="All markets" />;
  if (!onOpen) return badges;
  return (
    <Tooltip label="Change the markets">
      <button type="button" onClick={() => onOpen(f)} aria-label={`Markets of ${f.label}`} style={{
        display: 'inline-flex', alignItems: 'center', height: 28, padding: '0 4px', marginLeft: -4, maxWidth: '100%',
        boxSizing: 'border-box', borderRadius: DS.radiusMd, cursor: 'pointer', border: 'none', background: 'transparent',
      }}>
        {badges}
      </button>
    </Tooltip>
  );
}

/* ════════════════════════════ Options ════════════════════════════ */

// The options of a select field: stored value + label, in order (drag to
// reorder) — as in DEV.
function OptionsModal({ field, onClose, onApply }) {
  const seq = React.useRef(0);
  const [rows, setRows] = React.useState(() => (field.values ?? []).map((o, i) => ({ ...o, rid: `o${i}` })));
  const [dragging, setDragging] = React.useState(null);
  const set = (rid, p) => setRows((r) => r.map((o) => (o.rid === rid ? { ...o, ...p } : o)));
  const add = () => {
    const next = Math.max(0, ...rows.map((o) => Number(o.value) || 0)) + 1;
    setRows((r) => [...r, { value: String(next), label: '', rid: `n${seq.current++}` }]);
  };
  const moveOver = (rid) => {
    if (dragging == null || dragging === rid) return;
    setRows((r) => {
      const from = r.findIndex((o) => o.rid === dragging);
      const to = r.findIndex((o) => o.rid === rid);
      const next = [...r];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
  };

  const clean = rows.map(({ value, label }) => ({ value: value.trim(), label: label.trim() }));
  const dupes = new Set(clean.map((o) => o.value).filter((v, i, all) => v && all.indexOf(v) !== i));
  const invalid = clean.some((o) => !o.value || !o.label) || dupes.size > 0;
  const changed = JSON.stringify(clean) !== JSON.stringify((field.values ?? []).map(({ value, label }) => ({ value, label })));

  const head = { ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong };
  return (
    <Modal open onClose={onClose} variant="center" size="md" title={`Options of ${field.label}`}
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled={!changed || invalid} onClick={() => onApply(clean)}>Apply</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '20px 24px 24px' }}>
        {rows.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 1fr 32px', gap: 8 }}>
            <span /><span style={head}>Value</span><span style={head}>Label</span><span />
          </div>
        )}
        {rows.map((o) => (
          <div key={o.rid}
            onDragOver={(e) => { e.preventDefault(); moveOver(o.rid); }}
            style={{
              display: 'grid', gridTemplateColumns: '24px 1fr 1fr 32px', gap: 8, alignItems: 'start',
              opacity: dragging === o.rid ? 0.5 : 1,
            }}>
            <span draggable onDragStart={() => setDragging(o.rid)} onDragEnd={() => setDragging(null)}
                  aria-label="Drag to reorder" style={{ height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'grab' }}>
              <Ico.Drag s={16} c={DS.textSecondary} />
            </span>
            <Field value={o.value} onChange={(e) => set(o.rid, { value: e.target.value })} placeholder="Value"
                   error={dupes.has(o.value.trim()) ? 'Already used' : null} aria-label="Value" />
            <Field value={o.label} onChange={(e) => set(o.rid, { label: e.target.value })} placeholder="Label" aria-label="Label" />
            <span style={{ height: 36, display: 'flex', alignItems: 'center' }}>
              <Tooltip label="Delete the option">
                <IconBtn kind="Ghost" size="Md" aria-label={`Delete ${o.label || o.value}`}
                         icon={<Ico.TrashBin s={16} c={DS.textDefault} />}
                         onClick={() => setRows((r) => r.filter((x) => x.rid !== o.rid))} />
              </Tooltip>
            </span>
          </div>
        ))}
        {rows.length === 0 && <Note tone="info">No option yet — add the first one.</Note>}
        <div>
          <Btn type="Tertiary" iconLeft={<Ico.Plus s={16} c={DS.actionPrimary} />} onClick={add}>Add an option</Btn>
        </div>
      </div>
    </Modal>
  );
}

/* ════════════════════════════ Segmentation objects ════════════════════════════ */

const TABS = Object.keys(OBJECTS);
const objName = (id) => SEG_OBJECTS.find((o) => o.id === id)?.name;

// The groups as checkbox chips — only when creating a field; afterwards they
// are managed from Manage groups.
const GROUP_NAMES = SEG_OBJECTS.map((o) => o.name);
const GROUP_INFO = 'Puts this field in a set of fields about the same topic, such as Ticketing. Tenants switch on a whole set at once with Add a group.';
const CATEGORY_INFO = 'Where this field is displayed as a filter in the segmentation engine. The tenant sets its name in each one.';
function GroupChips({ value, onChange, label = 'Groups', info }) {
  return (
    <MarketFilter label={label} info={info} markets={GROUP_NAMES} value={value.map(objName)}
      onChange={(names) => onChange(SEG_OBJECTS.filter((o) => names.includes(o.name)).map((o) => o.id))} />
  );
}

// The Group cell: badges, read only in both admins — groups are managed from
// Manage groups, never field by field.
function GroupsCell({ f }) {
  return <BadgeList values={f.objects.map(objName)} none="None" />;
}

// Fields of an object, per tab: "Ticket — Status, Price…"
function FieldsByTab({ draft, id }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {TABS.map((t) => {
        const list = draft[t].filter((f) => f.objects.includes(id));
        if (!list.length) return null;
        return (
          <span key={t} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong, minWidth: 104 }}>{OBJECTS[t].tab}</span>
            {list.map((f) => <Badge key={f.id} tone="neutral">{f.label}</Badge>)}
          </span>
        );
      })}
    </span>
  );
}

// Public: which fields an object holds, on every tab.
function ObjectEditor({ o, draft, onClose, onSave }) {
  const [ids, setIds] = React.useState(() => TABS.flatMap((t) => draft[t].filter((f) => f.objects.includes(o.id)).map((f) => f.id)));
  return (
    <Modal open onClose={onClose} title={o.name} subtitle={`Counts ${o.unit}`}
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" onClick={() => onSave(new Set(ids))}>Apply</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 24px 24px' }}>
        {TABS.map((t) => (
          <div key={t} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>{OBJECTS[t].tab} fields</span>
            <MultiSelect width="100%" maxChips={6}
              value={ids.filter((id) => draft[t].some((f) => f.id === id))}
              onChange={(v) => setIds((x) => [...x.filter((id) => !draft[t].some((f) => f.id === id)), ...v])}
              placeholder={`None — ${o.name} uses no ${OBJECTS[t].noun} field`}
              options={draft[t].map((f) => ({ value: f.id, label: f.label }))} />
          </div>
        ))}
        <Note tone="info">A field can belong to several groups. Changes are saved with the page's Save.</Note>
      </div>
    </Modal>
  );
}

function ObjectsDrawer({ draft, onChange, onClose }) {
  const [editing, setEditing] = React.useState(null);
  return (
    <>
      <Modal open onClose={onClose} title="Manage groups" subtitle="Map the fields to each group — a field can be in several"
        footer={<div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}><Btn type="Tertiary" onClick={onClose}>Close</Btn></div>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px 24px' }}>
          {SEG_OBJECTS.map((o) => {
            const n = TABS.reduce((c, t) => c + draft[t].filter((f) => f.objects.includes(o.id)).length, 0);
            return (
              <div key={o.id} style={{ display: 'flex', gap: 12, border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusLg, padding: '12px 12px 12px 12px' }}>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong }}>
                        {o.name} <span style={{ ...TY.bodyMd, color: DS.textDefault }}>· {n} field{n > 1 ? 's' : ''}</span>
                      </span>
                      <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>Counts {o.unit}</span>
                    </span>
                    <Tooltip label="Map its fields">
                      <IconBtn kind="Ghost" size="Sm" aria-label={`Edit ${o.name}`} icon={<Ico.Edit s={14} c={DS.actionPrimary} />} onClick={() => setEditing(o)} />
                    </Tooltip>
                  </span>
                  <FieldsByTab draft={draft} id={o.id} />
                </span>
              </div>
            );
          })}
        </div>
      </Modal>
      {editing && (
        <ObjectEditor o={editing} draft={draft} onClose={() => setEditing(null)}
          onSave={(ids) => { onChange(editing.id, ids); setEditing(null); }} />
      )}
    </>
  );
}

// Tenant: pick an object, Apply switches on all its fields of the tenant's
// market, on every tab — the page's Save publishes it.
function ApplyObjectModal({ draft, visible, onClose, onApply }) {
  const rows = SEG_OBJECTS.map((o) => {
    const list = TABS.flatMap((t) => draft[t].filter((f) => visible(f) && f.objects.includes(o.id)));
    return { ...o, list, on: list.filter((f) => isLocked(f) || f.activated).length };
  }).filter((o) => o.list.length && o.on < o.list.length); // only the groups that still add something
  const [pick, setPick] = React.useState(() => rows[0]?.id ?? null);
  const chosen = rows.find((o) => o.id === pick);
  return (
    <Modal open onClose={onClose} variant="center" size="md" title="Add a group"
      subtitle="Switches on every field of the group, on every tab"
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled={!chosen} onClick={() => onApply(chosen)}>Add</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px 24px' }}>
        {rows.length === 0 && <Note tone="info">Every group offered to your market is already added.</Note>}
        {rows.map((o) => (
          <label key={o.id} style={{
            display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 16px', borderRadius: DS.radiusLg, cursor: 'pointer',
            border: `1px solid ${pick === o.id ? DS.brandPrimary : DS.borderSection}`,
            background: pick === o.id ? DS.brandPrimarySubtle : DS.surfaceCanvas,
          }}>
            <span style={{ paddingTop: 2 }}><Radio name="segobj" checked={pick === o.id} onChange={() => setPick(o.id)} /></span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong }}>
                {o.name} <span style={{ ...TY.bodyMd, color: DS.textDefault }}>· {o.list.length - o.on} field{o.list.length - o.on > 1 ? 's' : ''} to add</span>
              </span>
              <FieldsByTab draft={Object.fromEntries(TABS.map((t) => [t, draft[t].filter(visible)]))} id={o.id} />
            </span>
          </label>
        ))}
      </div>
    </Modal>
  );
}

/* ════════════════════════════ Load from XLSX ════════════════════════════ */

// The dropzone does not exist in the DS yet — a placeholder until it does.
function XlsxModal({ obj, onClose }) {
  return (
    <Modal open onClose={onClose} variant="center" size="md" title="Load from XLSX"
      subtitle={`Add or update ${OBJECTS[obj].noun} fields of the referential from a spreadsheet`}
      footer={(
        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled>Load</Btn>
        </div>
      )}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 24px 24px' }}>
        <Placeholder name="File dropzone" note="Drop an .xlsx file or browse — not in the DS yet" height={140} />
        <Note tone="info">
          One row per field, matched on the key: key, label, definition, type, markets, mandatory, section,
          table, required, values. Rows with a new key add a field; the others update it.
        </Note>
      </div>
    </Modal>
  );
}

/* ════════════════════════════ Previews ════════════════════════════ */

const PLACEHOLDER = {
  date: 'DD/MM/YYYY', datetime: 'DD/MM/YYYY HH:MM', integer: '0', float: '0.00', boolean: 'Yes / No',
  select: 'Select…', country: 'Select a country', phone: '+33 6 12 34 56 78', text: 'Write…',
  Contact: 'Search a contact', Structure: 'Search a structure', Event: 'Search an event',
};

function DrawerPreview({ obj, fields, onClose }) {
  const active = fields.filter((f) => f.section);
  return (
    <Modal open onClose={onClose} title={`Add a ${OBJECTS[obj].noun}`} subtitle="Preview — as configured, unsaved changes included"
      footer={<div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}><Btn type="Tertiary" onClick={onClose}>Close</Btn></div>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '20px 24px 24px' }}>
        {SECTIONS[obj].map((s) => {
          const list = active.filter((f) => f.section.id === s.id).sort((a, b) => a.section.pos - b.section.pos);
          if (!list.length) return null;
          return (
            <React.Fragment key={s.id}>
              <DrawerSection title={s.label} />
              {list.map((f) => (
                <Field key={f.id} label={f.label} required={f.required} value="" onChange={() => {}}
                       placeholder={PLACEHOLDER[f.type] ?? 'Enter a value…'} />
              ))}
            </React.Fragment>
          );
        })}
        {active.length === 0 && <Note tone="info">No activated field is placed in a section yet.</Note>}
      </div>
    </Modal>
  );
}

const SAMPLE = {
  email: ['camille.martin@mail.fr', 'hugo.bernard@mail.fr', 'lea.petit@mail.fr'],
  firstname: ['Camille', 'Hugo', 'Léa'],
  lastname: ['Martin', 'Bernard', 'Petit'],
  phone: ['+33 6 12 34 56 78', '+33 6 98 76 54 32', '—'],
  city: ['Lyon', 'Paris', 'Nantes'],
  country: ['France', 'France', 'Belgium'],
  account_status: ['Active', 'Active', 'Inactive'],
  origin: ['SecuTix', 'Weezevent', 'SecuTix'],
  barcode: ['4820 1193 0042', '4820 1193 0043', '4820 1193 0044'],
  number: ['T-88214', 'T-88215', 'T-88301'],
  type_of: ['Sold', 'Sold', 'Refunded'],
  event: ['Cyrano de Bergerac', 'Le Misanthrope', 'Cyrano de Bergerac'],
  representation_date: ['14/11/2026 20:00', '21/11/2026 20:00', '15/11/2026 15:00'],
  category: ['Stalls', 'Balcony', 'Stalls'],
  pricing_formula: ['Full', 'Student', 'Full'],
  amount: ['€32.00', '€24.00', '€32.00'],
  beneficiary_customer_id: ['Camille Martin', 'Hugo Bernard', 'Léa Petit'],
  name: ['Cyrano — Friday evening', 'Cyrano — Saturday matinee', 'Le Misanthrope — premiere'],
  start_date_time: ['14/11/2026 20:00', '15/11/2026 15:00', '21/11/2026 20:00'],
  season: ['2026-2027', '2026-2027', '2026-2027'],
  venue: ['Main hall', 'Main hall', 'Studio'],
  brand: ['Classics', 'Classics', 'Creations'],
  max_filling: ['820', '820', '240'],
  open: ['Yes', 'Yes', 'No'],
};
const sampleOf = (f, i) => SAMPLE[f.key]?.[i] ?? ({
  date: '12/03/2025', integer: String(3 + i * 2), float: '€120.00', boolean: i % 2 ? 'No' : 'Yes',
}[f.type] ?? '—');

function TablePreview({ obj, fields, onClose }) {
  const cols = fields.filter((f) => f.table).sort((a, b) => a.tablePos - b.tablePos);
  return (
    <Modal open onClose={onClose} variant="center" size="lg" width={960}
      title={`${OBJECTS[obj].table} table`} subtitle="Preview — the columns on offer, unsaved changes included"
      footer={<div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}><Btn type="Tertiary" onClick={onClose}>Close</Btn></div>}>
      <div style={{ padding: '20px 24px 24px' }}>
        {cols.length ? (
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: cols.length * 170 }}>
              <Table
                columns={cols.map((f) => ({ key: f.id, label: f.label, width: 170 }))}
                rows={[0, 1, 2]}
                rowId={(i) => i}
                cell={(i, key) => sampleOf(cols.find((f) => f.id === key), i)}
              />
            </div>
          </div>
        ) : <Note tone="info">No activated field is shown in the table.</Note>}
      </div>
    </Modal>
  );
}

/* ════════════════════════════ Page ════════════════════════════ */

function ListSkeleton() {
  return (
    <div style={{
      background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusXl,
      boxShadow: DS.shadowSm, padding: '12px 24px 16px', display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <Skeleton w={280} h={36} r={8} />
      {[1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} w="100%" h={40} r={6} />)}
    </div>
  );
}

export default function ContactFields() {
  const [pageState, setPageState] = React.useState('ready');
  const [obj, setObj] = React.useState('contact');
  const [saved, setSaved] = React.useState(() => clone(publishedFields()));
  const [draft, setDraft] = React.useState(() => clone(publishedFields()));
  const [query, setQuery] = React.useState('');
  const [sort, setSort] = React.useState({ key: null, dir: null }); // null = catalogue order
  const [adding, setAdding] = React.useState(false);
  const [optionsOf, setOptionsOf] = React.useState(null);
  const [marketsOf, setMarketsOf] = React.useState(null);
  const [filtersOf, setFiltersOf] = React.useState(null);
  const [objectsOpen, setObjectsOpen] = React.useState(false);
  const [applyOpen, setApplyOpen] = React.useState(false);
  const [translating, setTranslating] = React.useState(null); // { field, anchor }
  const [preview, setPreview] = React.useState(null); // 'drawer' | 'table'
  const [xlsx, setXlsx] = React.useState(false);
  const [scope, setScope] = React.useState('public'); // 'public' | 'tenant'
  const [markets, setMarkets] = React.useState([]);
  const isPublic = scope === 'public';
  const [toast, setToast] = React.useState(null);

  const closeTranslations = React.useCallback(() => setTranslating(null), []);
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

  // The public referential holds every market's fields; a tenant sees its own.
  const fields = isPublic ? draft[obj] : draft[obj].filter(inTenantMarket);

  // Changed fields across both objects — what Save will write.
  const changes = Object.keys(draft).reduce((n, o) => n + draft[o].filter((f) =>
    JSON.stringify(f) !== JSON.stringify(saved[o].find((x) => x.id === f.id))).length, 0);

  const patch = (id, p) => setDraft((d) => ({
    ...d,
    [obj]: d[obj].map((f) => (f.id === id ? { ...f, ...(typeof p === 'function' ? p(f) : p) } : f)),
  }));

  const moveToSection = (f, sectionId) => setDraft((d) => {
    const list = d[obj];
    const last = Math.max(0, ...list.filter((x) => x.section?.id === sectionId && x.id !== f.id).map((x) => x.section.pos));
    const next = list.map((x) => (x.id === f.id ? { ...x, section: sectionId ? { id: sectionId, pos: last + 1 } : null } : x));
    return { ...d, [obj]: compactSections(next) };
  });

  const toggleTable = (f) => setDraft((d) => ({
    ...d,
    [obj]: compactTable(d[obj].map((x) => (x.id === f.id ? { ...x, table: !x.table, tablePos: null } : x))),
  }));

  const setObjectFields = (id, ids) => setDraft((d) => Object.fromEntries(Object.entries(d).map(([t, list]) => [t, list.map((f) => {
    const has = f.objects.includes(id);
    if (ids.has(f.id) === has) return f;
    return { ...f, objects: has ? f.objects.filter((x) => x !== id) : SEG_OBJECTS.map((o) => o.id).filter((x) => x === id || f.objects.includes(x)) };
  })])));

  const applyObject = (o) => {
    const n = o.list.filter((f) => !isLocked(f) && !f.activated).length;
    const ids = new Set(o.list.map((f) => f.id));
    setDraft((d) => Object.fromEntries(Object.entries(d).map(([t, list]) => [t, list.map((f) => (ids.has(f.id) && !isLocked(f) ? { ...f, activated: true } : f))])));
    setApplyOpen(false);
    flash(`${o.name} added — ${n} field${n > 1 ? 's' : ''} switched on. Save to publish.`);
  };

  const addField = (p) => {
    const f = {
      id: `new_${Date.now()}`, origin: 'custom', definition: '', markets: 'all', activated: false, wasActivated: false,
      section: null, table: false, tablePos: null, required: false, brevo: false, ...p,
    };
    setDraft((d) => {
      const list = d[obj];
      const last = Math.max(0, ...list.filter((x) => x.section?.id === p.section).map((x) => x.section.pos));
      const placed = { ...f, section: p.section ? { id: p.section, pos: last + 1 } : null };
      return { ...d, [obj]: compactTable([...list, placed]) };
    });
    flash(`${f.label} added — Save to publish it`);
  };

  const save = () => {
    const next = Object.fromEntries(Object.entries(draft).map(([o, list]) =>
      [o, list.map((f) => (f.activated ? { ...f, wasActivated: true } : f))]));
    setSaved(clone(next));
    setDraft(clone(next));
    publishFields(clone(next)); // the segmentation engine reads what was saved
    flash(`${changes} field${changes > 1 ? 's' : ''} saved`);
  };

  const q = query.trim().toLowerCase();
  // Ticked markets keep the fields offered to them: theirs, and every market's.
  const inMarkets = (f) => !isPublic || !markets.length || f.markets === 'all' || f.markets.some((m) => markets.includes(m));
  const shown = fields.filter((f) => inMarkets(f) && (!q || `${f.label} ${f.key} ${f.definition}`.toLowerCase().includes(q)));
  const sortVal = (f) => (sort.key === 'type' ? f.type : f.label);
  const sorted = sort.dir
    ? [...shown].sort((a, b) => sortVal(a).localeCompare(sortVal(b)) * (sort.dir === 'asc' ? 1 : -1))
    : shown;

  const groups = FIELD_GROUPS.map((g) => {
    const rows = sorted.filter((f) => groupOf(f) === g.id);
    // As in DEV: the groups with fields start collapsed, empty ones open.
    return { ...g, rows, count: rows.length, defaultOpen: rows.length === 0 };
  });

  const sw = (key) => (f) => patch(f.id, (x) => ({ [key]: !x[key] }));
  const pos = (n) => <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>#{n}</span>;
  // Not Contact: no table or drawer of its own — one switch for the contact
  // record's Purchase history instead of Section and Table.
  const history = hasHistory(obj);
  const placement = (sectionW, tableW) => (history
    ? [
      { key: 'filters', label: 'Seg. Engine', width: 168, sortable: false, info: CATEGORY_INFO },
      { key: 'history', label: 'Purchase history', type: 'switch', width: 176, sortable: false, onToggle: sw('history') },
    ]
    : [
      { key: 'section', label: 'Section', width: sectionW, sortable: false },
      { key: 'table', label: 'Table', type: 'switch', width: tableW, sortable: false, onToggle: isPublic ? toggleTable : sw('table') },
    ]);
  const columns = isPublic ? [
    { key: 'field', label: 'Field' },
    { key: 'definition', label: 'Definition', width: 160, sortable: false },
    { key: 'markets', label: 'Markets', width: 184, sortable: false },
    { key: 'objects', label: 'Group', width: 176, sortable: false, info: GROUP_INFO },
    { key: 'mandatory', label: 'Mandatory', type: 'switch', width: 136, sortable: false, onToggle: sw('mandatory') },
    { key: 'type', label: 'Type', width: 108 },
    ...placement(196, 104),
    { key: 'required', label: 'Required', type: 'switch', width: 112, sortable: false, onToggle: sw('required') },
    { key: 'values', label: 'Values', width: 156, sortable: false },
  ] : [
    { key: 'field', label: 'Field' },
    { key: 'definition', label: 'Definition', width: 180, sortable: false },
    { key: 'type', label: 'Type', width: 112 },
    { key: 'objects', label: 'Group', width: 176, sortable: false, info: GROUP_INFO },
    { key: 'activated', label: 'Activated', type: 'switch', width: 116, sortable: false, onToggle: sw('activated') },
    ...placement(212, 96),
    { key: 'required', label: 'Required', type: 'switch', width: 108, sortable: false, onToggle: sw('required') },
    // Brevo syncs contact attributes — Contact only.
    ...(history ? [] : [{ key: 'brevo', label: 'Brevo sync', type: 'switch', width: 132, sortable: false, onToggle: sw('brevo') }]),
  ];
  const cell = (f, key) => {
    if (key === 'field') return <FieldCell f={f} showMarkets={!isPublic}
      onEdit={(field, anchor) => setTranslating((t) => (t?.field.id === field.id ? null : { field, anchor }))} />;
    if (key === 'definition') return <Ellipsed>{f.definition}</Ellipsed>;
    if (key === 'markets') return <MarketsCell f={f} onOpen={f.origin === 'entity' ? null : setMarketsOf} />;
    // Entity fields are native to the object — mandatory does not apply.
    if (key === 'mandatory') return f.origin === 'entity' ? null : !!f.mandatory;
    if (key === 'type') return f.type;
    if (key === 'objects') return <GroupsCell f={f} />;
    if (key === 'activated') return isLocked(f) ? { on: true, disabled: true } : f.activated;
    // Public sets where a field is offered as a filter; the tenant reads it.
    if (key === 'filters') return <FiltersCell f={f} onOpen={isPublic || filterEntries(f.filters).length ? setFiltersOf : null} tenant={!isPublic} />;
    if (key === 'section') return <SectionCell obj={obj} f={f} onChange={(s) => moveToSection(f, s)} />;
    if (key === 'table' && isPublic) return { on: f.table, suffix: f.table ? pos(f.tablePos) : null };
    if (key === 'required' && f.requiredLocked) {
      return {
        on: true, disabled: true,
        suffix: <Tooltip label="Identifies the record — always required"><span style={{ display: 'flex' }}><Ico.Lock s={14} /></span></Tooltip>,
      };
    }
    if (key === 'values') {
      if (f.type !== 'select') return '';
      const n = f.values?.length ?? 0;
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {n} option{n === 1 ? '' : 's'}
          </span>
          <span style={{ flexShrink: 0, display: 'flex' }}>
            <Tooltip label="Edit the options">
              <IconBtn style={{ margin: '-4px 0' }} kind="Ghost" size="Sm" aria-label={`Options of ${f.label}`}
                       icon={<Ico.List s={16} c={DS.actionPrimary} />} onClick={() => setOptionsOf(f)} />
            </Tooltip>
          </span>
        </span>
      );
    }
    return f[key];
  };

  function renderList() {
    if (pageState === 'loading') return <ListSkeleton />;
    if (pageState === 'error') return <ErrorState title="Couldn't load the fields." sub="Try again in a few minutes." />;
    return (
      // min width: the DEV columns need ~1200px (tenant) / ~1500px (public); narrower screens scroll the
      // table sideways rather than crushing the Field column.
      <div style={{ overflowX: 'auto', margin: -2, padding: 2 }}>
      <Table
        key={obj}
        style={{ minWidth: (isPublic ? 1610 : 1420) - (history ? (isPublic ? -44 : 96) : 0) }}
        columns={columns}
        groups={groups}
        rowId={(f) => f.id}
        cell={cell}
        sortKey={sort.dir ? sort.key : null}
        sortDir={sort.dir}
        // Field and Type: asc → desc → catalogue order; another column restarts at asc.
        onSort={(key) => setSort((x) => (x.key !== key ? { key, dir: 'asc' }
          : { key, dir: x.dir === 'asc' ? 'desc' : x.dir === 'desc' ? null : 'asc' }))}
        // As in DEV: search and count on the left; the actions and Save on the
        // right. Save sits here, next to the list it saves, not in the PageHeader.
        toolbar={{
          secondaryAction: isPublic ? (
            <>
              <Btn type="Secondary" onClick={() => setXlsx(true)}>Load from XLSX</Btn>
              <Btn type="Secondary" onClick={() => setAdding(true)}>Add a field</Btn>
            </>
          ) : null,
          primaryAction: <Btn type="Primary" disabled={changes === 0} onClick={save}>Save</Btn>,
          leftExtra: (
            <>
            <SearchField value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a field" style={{ width: 280 }} />
            <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault, whiteSpace: 'nowrap' }}>
              {shown.length} of {fields.length} fields shown
              {changes > 0 && <span style={{ color: DS.brandOnSurface, fontWeight: 600 }}> · {changes} unsaved change{changes > 1 ? 's' : ''}</span>}
            </span>
            </>
          ),
        }}
        emptyState={(
          <div style={{ padding: '24px 24px 32px' }}>
            <EmptyState icon={<Ico.Search s={28} c={DS.textSecondary} />} title="No field matches your search"
                        sub="Try another label or key, or clear the search." cta={null} />
          </div>
        )}
      />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', fontFamily: DS.ff, display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <PageHeader
        title={isPublic ? 'Field referential' : 'Contact fields'}
        description={isPublic ? 'Fields offered to clients, by entity and market.' : 'Activate and customize the fields offered to your market.'}
        actions={isPublic ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn type="Secondary" onClick={() => setObjectsOpen(true)}>Manage groups</Btn>
            <Btn type="Secondary" onClick={() => flash('Create a referential isn’t prototyped yet')}>Create a referential</Btn>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            {/* Previews: tenant only, on the Contact tab */}
            {obj === 'contact' && (
              <>
                <Btn type="Secondary" onClick={() => setPreview('drawer')}>Creation drawer preview</Btn>
                <Btn type="Secondary" onClick={() => setPreview('table')}>Table preview</Btn>
              </>
            )}
            <Btn type="Secondary" onClick={() => setApplyOpen(true)}>Add a group</Btn>
          </div>
        )}
      />

      <Tabs value={obj} divider onChange={(v) => { setObj(v); setQuery(''); setPreview(null); }}
            tabs={Object.entries(OBJECTS).map(([value, o]) => ({ value, label: o.tab }))} />

      {isPublic && pageState === 'ready' && (
        <MarketFilter markets={FIELD_MARKETS} value={markets} onChange={setMarkets} counts={marketCounts(fields)} />
      )}

      {renderList()}

      {adding && (
        <AddFieldDrawer obj={obj} fields={draft[obj]} onClose={() => setAdding(false)}
          onApply={(p) => { addField(p); setAdding(false); }} />
      )}
      {translating && (
        <TranslationsPopover key={translating.field.id} field={translating.field} anchor={translating.anchor}
          onClose={closeTranslations}
          onConfirm={(labels) => {
            patch(translating.field.id, { labels, label: labels.en || labels.fr || translating.field.label });
            setTranslating(null);
          }} />
      )}
      {filtersOf && (
        <FiltersModal field={filtersOf} tenant={!isPublic} onClose={() => setFiltersOf(null)}
          onApply={(filters) => { patch(filtersOf.id, { filters }); setFiltersOf(null); }} />
      )}
      {marketsOf && (
        <MarketsModal field={marketsOf} onClose={() => setMarketsOf(null)}
          onApply={(markets) => { patch(marketsOf.id, { markets }); setMarketsOf(null); }} />
      )}
      {optionsOf && (
        <OptionsModal field={optionsOf} onClose={() => setOptionsOf(null)}
          onApply={(values) => { patch(optionsOf.id, { values }); setOptionsOf(null); }} />
      )}
      {objectsOpen && <ObjectsDrawer draft={draft} onChange={setObjectFields} onClose={() => setObjectsOpen(false)} />}
      {applyOpen && (
        <ApplyObjectModal draft={draft} visible={inTenantMarket} onClose={() => setApplyOpen(false)} onApply={applyObject} />
      )}
      {xlsx && <XlsxModal obj={obj} onClose={() => setXlsx(false)} />}
      {/* Tenant previews: what the tenant's users get — its activated fields. */}
      {preview === 'drawer' && <DrawerPreview obj={obj} fields={fields.filter(isActive)} onClose={() => setPreview(null)} />}
      {preview === 'table' && <TablePreview obj={obj} fields={fields.filter(isActive)} onClose={() => setPreview(null)} />}

      <Toast toast={toast} />

      <StatePreview groups={[
        {
          label: 'State', value: pageState, onChange: setPageState,
          options: [{ id: 'ready', label: 'Ready' }, { id: 'loading', label: 'Loading' }, { id: 'error', label: 'Error' }],
        },
        {
          label: 'Admin', value: scope, onChange: (v) => { setScope(v); setPreview(null); setXlsx(false); setAdding(false); setTranslating(null); setOptionsOf(null); setObjectsOpen(false); setApplyOpen(false); setMarketsOf(null); setFiltersOf(null); },
          options: [{ id: 'public', label: 'Public' }, { id: 'tenant', label: 'Tenant' }],
        },
      ]} />
    </div>
  );
}
