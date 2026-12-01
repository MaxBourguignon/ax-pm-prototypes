/**
 * Admin · Segmentation use cases — mock data, helpers and a tiny shared store.
 *
 * A use case is a pre-saved segment shown as a ready-made example in the
 * tenant's segmentation engine (the "Add a filter" modal). Its criteria are the
 * engine's own segment JSON — the exact object the Contacts builder edits:
 *
 *   { "topLogic": "AND", "blocks": [ { "logic": "AND", "filters": [
 *       { "objId": "contact", "fieldId": "emailOptIn", "op": "is", "val": ["Yes"] } ] } ] }
 *
 * so it can be built with the same engine or pasted as JSON, and round-trips
 * between the two. Ids are runtime-only: stripped from the JSON, re-added on load.
 *
 * Scope
 *   public  Arenametrix library — offered to every tenant of the chosen markets
 *   tenant  belongs to one tenant only (the one shown in the admin header)
 */
import { useSyncExternalStore } from 'react';
import DATA_OBJECTS from '../../utils/dataObject';
import {
  OBJECT_ANCHORS, OPS, ANCHOR_OPS, uid, noValue, makeDefaultAnchorFilter,
} from '../Contacts/segment/segmentModel';

export const MARKETS = [
  'Aqua center', 'Concert venue', 'Festival', 'Fitness', 'Museum', 'Producer',
  'Ski resort', 'Sports club', 'Theatre', 'Theme park', 'Touristic place',
];

export const CURRENT_TENANT = 'Nom du client';
export const SCOPES = {
  public: { label: 'Public', sub: 'Arenametrix library, offered to every tenant of the selected markets' },
  tenant: { label: 'Tenant', sub: `Only for ${CURRENT_TENANT}` },
};

export const objectLabel = (id) => DATA_OBJECTS.find((o) => o.id === id)?.label ?? id;

/* ── Segment JSON ───────────────────────────────────────────────────────────── */

export const emptySegment = () => ({ topLogic: 'AND', blocks: [] });

// The JSON shown / pasted: the segment without runtime ids.
export const segmentToJson = (seg) =>
  JSON.stringify(seg ?? emptySegment(), (k, v) => (k === 'id' ? undefined : v), 2);

/* Parses pasted JSON into a segment the engine can render. Returns
   { segment } or { error } with a message an admin can act on. */
export function parseSegmentJson(text) {
  let raw;
  try { raw = JSON.parse(text); } catch (e) { return { error: `Not valid JSON — ${e.message}` }; }
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.blocks)) {
    return { error: 'Expected an object with a "blocks" array, e.g. { "topLogic": "AND", "blocks": [ … ] }.' };
  }
  const logic = (l) => (String(l ?? 'AND').toUpperCase() === 'OR' ? 'OR' : 'AND');
  const blocks = [];
  for (const [bi, b] of raw.blocks.entries()) {
    if (!Array.isArray(b?.filters)) return { error: `Block ${bi + 1} has no "filters" array.` };
    const filters = [];
    for (const [fi, f] of b.filters.entries()) {
      const where = `Block ${bi + 1}, filter ${fi + 1}`;
      const obj = DATA_OBJECTS.find((o) => o.id === f?.objId);
      if (!obj) return { error: `${where}: unknown object "${f?.objId}". Use one of ${DATA_OBJECTS.map((o) => o.id).join(', ')}.` };
      if (!obj.fields.some((x) => x.id === f.fieldId)) return { error: `${where}: "${f.fieldId}" is not a field of ${obj.label}.` };
      if (typeof f.op !== 'string') return { error: `${where}: missing "op".` };
      filters.push({ ...f, id: uid(), val: f.val ?? '' });
    }
    blocks.push({ id: uid(), logic: logic(b.logic), filters });
  }
  return { segment: { topLogic: logic(raw.topLogic), blocks } };
}

const withIds = (seg) => parseSegmentJson(JSON.stringify(seg)).segment;

/* ── Descriptions for the list ─────────────────────────────────────────────── */

const fieldOf = (f) => DATA_OBJECTS.find((o) => o.id === f.objId)?.fields.find((x) => x.id === f.fieldId);
const opText = (f, type) => ((OPS[type] ?? OPS.string).find((o) => o.v === f.op) || ANCHOR_OPS.find((o) => o.v === f.op) || { l: f.op }).l;
const valText = (v) => {
  if (Array.isArray(v)) return v.join(', ');
  const s = String(v ?? '');
  if (/^\d+\|[a-z]+$/.test(s)) return s.replace('|', ' ');
  return s.includes('|') ? s.split('|').join(' and ') : s;
};

export function describeFilter(f) {
  if (f.isAnchor) {
    const label = OBJECT_ANCHORS[f.objId]?.levels?.[f.anchorLevel]?.[f.anchorPolarity ?? 'positive']?.label ?? 'Anchor';
    return String(f.val) === '1' || f.anchorPolarity === 'negative' ? label : `${label} (${opText(f, 'number')} ${f.val})`;
  }
  const field = fieldOf(f);
  const op = opText(f, field?.type);
  return noValue(f.op) ? `${field?.label ?? f.fieldId} ${op}` : `${field?.label ?? f.fieldId} ${op} ${valText(f.val)}`;
}

export function describeSegment(seg) {
  const blocks = seg?.blocks ?? [];
  // A plain "has made a purchase" anchor only repeats the Objects column — it is
  // dropped from the summary when the block has refinements to show instead.
  const plainAnchor = (f) => f.isAnchor && f.anchorPolarity !== 'negative' && String(f.val) === '1';
  return blocks
    .map((b) => {
      const shown = b.filters.length > 1 ? b.filters.filter((f) => !plainAnchor(f)) : b.filters;
      return shown.map(describeFilter).join(b.logic === 'OR' ? ' or ' : ' · ');
    })
    .filter(Boolean)
    .join(seg.topLogic === 'OR' ? '  OR  ' : '  AND  ');
}

export const segmentObjects = (seg) =>
  [...new Set((seg?.blocks ?? []).flatMap((b) => b.filters.map((f) => f.objId)))];

/* ── Seed data ─────────────────────────────────────────────────────────────── */

const anchor = (objId, patch = {}) => {
  const { id: _id, ...a } = makeDefaultAnchorFilter(objId, () => 'x');
  return { ...a, ...patch };
};
const flt = (objId, fieldId, op, val = '') => ({ objId, fieldId, op, val });
const seg = (...filters) => ({ topLogic: 'AND', blocks: [{ logic: 'AND', filters }] });

const LIVE = ['Theatre', 'Concert venue', 'Festival', 'Museum', 'Producer'];

const uc = (id, name, description, segment, markets, usage, enabled = true, scope = 'public') =>
  ({ id, name, description, segment: withIds(segment), markets, usage, enabled, scope });

// Ordered: the list order is the order tenants see them in.
const SEED = [
  uc('uc_1', 'Abonnés newsletter', 'Contacts who accepted the newsletter opt-in',
     seg(flt('contact', 'emailOptIn', 'is', ['Yes'])), MARKETS, 214),
  uc('uc_2', 'Acheteurs récents', 'Bought at least once in the last 12 months',
     seg(anchor('consumptions'), flt('consumptions', 'lastPurchaseDate', 'last_n_time', '12|months')), MARKETS, 189),
  uc('uc_3', 'Contacts dormants', 'No purchase in the last 24 months',
     seg(anchor('consumptions'), flt('consumptions', 'lastPurchaseDate', 'more_than_n_time_ago', '24|months')), MARKETS, 96),
  uc('uc_4', 'Grands donateurs', 'Lifetime spend above €500',
     seg(anchor('consumptions'), flt('consumptions', 'totalAmount', 'gte', '500')), ['Theatre', 'Museum', 'Concert venue'], 41),
  uc('uc_5', 'Sans email valide', 'Email is missing — exclude from mailings',
     seg(flt('contact', 'email', 'is_not_set')), MARKETS, 12),
  uc('uc_6', 'Fidélité > 3 ans', 'Superseded by "Grands donateurs"',
     seg(flt('contact', 'createdAt', 'before', '2023-11-01')), ['Theatre'], 0, false),
  uc('uc_7', 'Spectateurs de la saison', 'Bought a ticket for the current season',
     seg(anchor('ticket'), flt('ticket', 'season', 'is', '2026-2027')), ['Theatre', 'Concert venue', 'Producer'], 133),
  uc('uc_8', 'Multi-spectateurs', 'Attended at least 3 events',
     seg(anchor('ticket'), flt('ticket', 'eventCount', 'gte', '3')), LIVE, 77),
  uc('uc_9', 'Festivaliers fidèles', 'Came to 2 editions or more',
     seg(anchor('ticket'), flt('ticket', 'eventCount', 'gte', '2'), flt('ticket', 'eventType', 'contains', 'Festival')), ['Festival'], 58),
  uc('uc_10', 'Abonnés saison', 'Holds an active season membership',
     seg(anchor('subscription')), ['Sports club'], 162),
  uc('uc_11', 'Acheteurs boutique', 'Bought merchandise in the online shop',
     seg(anchor('order')), ['Sports club', 'Theme park'], 88),
  uc('uc_12', 'Supporters sans abonnement', 'Bought match tickets but no membership',
     { topLogic: 'AND', blocks: [
       { logic: 'AND', filters: [anchor('ticket'), flt('ticket', 'eventCount', 'gte', '2')] },
       { logic: 'AND', filters: [anchor('subscription', { anchorPolarity: 'negative', op: 'eq', val: '0' })] },
     ] }, ['Sports club'], 0, false),
  uc('uc_13', 'Visiteurs de l\'été', 'Visited between June and August',
     seg(anchor('accessControl'), flt('accessControl', 'createdAt', 'between', '2026-06-01|2026-08-31')),
     ['Theme park', 'Aqua center', 'Touristic place', 'Museum'], 64),
  uc('uc_14', 'Skieurs réguliers', 'Visited 5 days or more this winter',
     seg(anchor('accessControl', { val: '5' })), ['Ski resort'], 39),
  uc('uc_15', 'Membres actifs', 'At least one registration in the last 3 months',
     seg(anchor('registration'), flt('registration', 'lastRegistrationDate', 'last_n_time', '3|months')), ['Fitness', 'Aqua center'], 51),

  // ── Tenant-only (Nom du client) ─────────────────────────────────────────────
  uc('uc_16', 'Amis du musée', 'Contacts tagged "Club friend" by the membership team',
     seg(flt('contact', 'tag', 'is', ['Club friend'])), [], 23, true, 'tenant'),
  uc('uc_17', 'Visiteurs nocturnes', 'Came to at least one late opening',
     seg(anchor('ticket'), flt('ticket', 'dayPart', 'is', ['Evening'])), [], 9, true, 'tenant'),
];

/* ── Store — shared by the list and the editor page ────────────────────────── */

let items = SEED;
let seq = 100;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export const useUseCases = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => listeners.delete(l); },
  () => items,
);
export const getUseCase = (id) => items.find((u) => u.id === id) ?? null;
export function saveUseCase(u) {
  if (u.id && items.some((x) => x.id === u.id)) items = items.map((x) => (x.id === u.id ? u : x));
  else items = [...items, { ...u, id: `uc_${seq++}` }];
  emit();
}
export function updateUseCases(fn) { items = fn(items); emit(); }
