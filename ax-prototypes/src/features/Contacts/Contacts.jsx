import { useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import contactsData from "../../../contacts.json";
import AddFilterModal from "./AddFilterModal";
import ContactFormDrawer from "./ContactFormDrawer";
import MergeContactsModal from "./MergeContactsModal";
import { DS, TY } from "../../utils/designSystem";
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import IconBtn from "../../components/Iconbtn";
import { Toggle } from '../../components/Controls';
import { Badge } from '../../components/Tag';
import { ConfirmDialog } from '../../components/Feedback';
import PageHeader from '../../components/PageHeader';
import Table from '../../components/Table';
import ListActionModal from "./ListActionModal";
import CreateListModal from "./CreateListModal";
import DeleteContactsModal from "./DeleteContactsModal";
import ExportContactsModal from "./ExportContactsModal";
import AssociateStructureModal from "./AssociateStructureModal";
import ConsentActionModal from "./ConsentActionModal";
import ColumnCustomizer from "../../components/ColumnCustomizer";
import ActionMenu from "../../components/ActionMenu";
import ViewsBar from "./ViewsBar";
import { withWallet } from "../../utils/walletPasses";
import { SendToMenu } from "../Destinations/DestinationsUI";
import ViewModal from "./ViewModal";
import { FilterBlock } from "./segment/SegmentBuilder";
import {
  OBJECT_ANCHORS, makeDefaultAnchorFilter, OPS, ANCHOR_OPS, uid, noValue, getField, makeBlock, makeSeg,
} from "./segment/segmentModel";
// ─────────────────────────────────────────────────────────────────────────────
// 3. CONTACTS DATA
// ─────────────────────────────────────────────────────────────────────────────

// Deterministic short hash from a contact id — used to display anonymized PII.
const anonHash = (id) => {
  const s = String(id);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, "0").slice(0, 8).toUpperCase();
};

// "1960-03-14" → "14/03/1960" (same format as the contact record).
const formatBirthDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
};

// Symbol AFTER the number, decimals only when needed: 1500 → "1,500 €", 44.8 → "44.80 €".
const formatMoney = (amount, currency = "EUR") => {
  if (amount == null) return "—";
  // Decimals only when there are some: 208 → "208 €", 44.8 → "44.80 €".
  const whole = Number.isInteger(amount);
  const parts = new Intl.NumberFormat("en-GB", {
    style: "currency", currency, currencyDisplay: "narrowSymbol",
    ...(whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
  }).formatToParts(amount);
  const symbol = parts.find((p) => p.type === "currency")?.value ?? currency;
  const number = parts.filter((p) => p.type !== "currency" && p.type !== "literal").map((p) => p.value).join("");
  return `${number} ${symbol}`;
};

// Recency = days since the last non-cancelled ticket purchase — same rule and
// same reference date as the contact record (ContactRecord.jsx consumptionMetrics),
// so a contact shows the same figure in both places. Declared here, not with
// SEG_TODAY below: CONTACTS is built at module load and would hit its TDZ.
const RECENCY_TODAY = new Date("2026-06-05T00:00:00");
const recencyDays = (tickets = []) => {
  const last = tickets
    .filter((t) => t.purchaseDate && !String(t.status).toLowerCase().startsWith("cancel"))
    .reduce((max, t) => (!max || t.purchaseDate > max ? t.purchaseDate : max), null);
  return last ? Math.max(0, Math.round((RECENCY_TODAY - new Date(`${last}T00:00:00`)) / 86400000)) : null;
};

// Display formatting per column; the row keeps raw values so sorting stays right.
const CELL_FORMAT = {
  recency: (c) => (c.recency == null ? "—" : `${new Intl.NumberFormat("en-GB").format(c.recency)} d.`),
  birthDate: (c) => formatBirthDate(c.birthDate),
  totalSpending: (c) => formatMoney(c.totalSpending, c.currency),
};

const CONTACTS = contactsData.map((c, i) => {
  // Contacts linked to purchases are anonymized on deletion rather than removed —
  // they stay in the base with their PII replaced by a hash. (~1 in 6 here.)
  const anonymized = i % 6 === 3;
  const base = {
    id: c.id,
    firstName: c.identity.firstName, lastName: c.identity.lastName,
    email: c.identity.email, age: c.identity.age, birthDate: c.identity.dateOfBirth, gender: c.identity.gender,
    phone: c.coordinates?.phone, postalCode: c.coordinates?.postalCode, country: c.coordinates?.country,
    structure: c.structure, loyalty: c.loyalty, lists: c.lists,
    acquisitionSource: c.source?.acquisitionSource, createdAt: c.source?.createdAt,
    totalSpending: c.stats?.totalSpending?.amount, currency: c.stats?.totalSpending?.currency || "EUR", lastPurchaseDate: c.stats?.lastPurchase?.date, recency: recencyDays(c.tickets),
    _fullData: withWallet(c), anonymized,
  };
  if (!anonymized) return base;
  const h = anonHash(c.id);
  // PII scrubbed (the full birthdate included); analytics fields (age, spending, country…) preserved.
  return { ...base, firstName: "Anonymized", lastName: `#${h}`, email: `${h.toLowerCase()}@anonymized`, phone: "•••• •••• ••", gender: "—", birthDate: null };
});

const PAGE_SIZE = 10;

// ─────────────────────────────────────────────────────────────────────────────
// 6. EVALUATOR
// ─────────────────────────────────────────────────────────────────────────────

/* Several values: a positive operator matches ANY of them ("is A or B"), a
   negative one must hold for ALL ("is neither A nor B"). */
const NEGATIVE_OPS = ["is_not", "not_contains", "not in"];

/* "Today" for relative date filters — the prototype's reference date, so
   "in the next 30 days" gives the same result whenever the demo runs. */
const SEG_TODAY = new Date("2026-06-05T00:00:00");
const shiftDate = (d, n, unit) => {
  const x = new Date(d);
  if (unit === "years") x.setFullYear(x.getFullYear() + n);
  else if (unit === "months") x.setMonth(x.getMonth() + n);
  else x.setDate(x.getDate() + n);
  return x;
};
const sameDay = (a, b) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

/* Date operators. A missing date never matches (is_set / is_not_set are
   handled before this). An empty value leaves the filter open. */
const evalDate = (raw, op, val) => {
  if (op === "is_today") return !!raw && sameDay(new Date(raw), SEG_TODAY);
  if (!val) return true;
  if (!raw) return false;
  const d = new Date(raw);
  if (op === "between") {
    const [a, b] = String(val).split("|");
    return (!a || d >= new Date(a)) && (!b || d <= new Date(b));
  }
  if (["last_n_time", "next_n_time", "more_than_n_time_ago", "exactly_n_time_ago", "in_time"].includes(op)) {
    const [n, unit] = String(val).split("|");
    const k = Number(n) || 0;
    if (op === "last_n_time") return d <= SEG_TODAY && d >= shiftDate(SEG_TODAY, -k, unit);
    if (op === "next_n_time") return d >= SEG_TODAY && d <= shiftDate(SEG_TODAY, k, unit);
    if (op === "more_than_n_time_ago") return d < shiftDate(SEG_TODAY, -k, unit);
    if (op === "exactly_n_time_ago") return sameDay(d, shiftDate(SEG_TODAY, -k, unit));
    return sameDay(d, shiftDate(SEG_TODAY, k, unit));            // in_time
  }
  const v = new Date(val);
  if (op === "is") return sameDay(d, v);
  if (op === "before") return d < v;
  if (op === "after") return d > v;
  return true;
};

/* `read(field)` returns the raw value a condition tests. Contact fields read
   the contact; subscription refinements read one subscription line. */
const evalCond = (contact, cond, read) => {
  if (Array.isArray(cond.val)) {
    if (!cond.val.length) return true;
    const op = { in: "is", "not in": "is_not" }[cond.op] ?? cond.op;
    const one = (v) => evalCond(contact, { ...cond, op, val: v }, read);
    return NEGATIVE_OPS.includes(cond.op) ? cond.val.every(one) : cond.val.some(one);
  }
  const field = getField(cond.objId, cond.fieldId);
  const raw = read ? read(field) : (contact[cond.fieldId] ?? contact[field.id]);
  const op = cond.op;
  if (op === "is_set") return raw !== undefined && raw !== null && raw !== "" && !(Array.isArray(raw) && raw.length === 0);
  if (op === "is_not_set") return raw === undefined || raw === null || raw === "" || (Array.isArray(raw) && raw.length === 0);
  if (field.type === "date") return evalDate(raw, op, cond.val);
  const val = String(cond.val || "").toLowerCase().trim();
  if (!val) return true;
  if (Array.isArray(raw)) {
    const items = raw.map((t) => String(t).toLowerCase());
    if (op === "is") return items.includes(val);
    if (op === "is_not") return !items.includes(val);
    if (op === "contains") return items.some((t) => t.includes(val));
    return true;
  }
  if (field.type === "number") {
    const n = parseFloat(val), r = parseFloat(raw);
    if (isNaN(n) || isNaN(r)) return true;
    if (op === "eq") return r === n;
    if (op === "gt") return r > n;
    if (op === "gte") return r >= n;
    if (op === "lt") return r < n;
    if (op === "lte") return r <= n;
    return true;
  }
  const s = String(raw || "").toLowerCase();
  if (op === "is") return s === val;
  if (op === "is_not") return s !== val;
  if (op === "contains") return s.includes(val);
  if (op === "not_contains") return !s.includes(val);
  if (op === "starts_with") return s.startsWith(val);
  return true;
};

/* ── Subscriptions: evaluated on the contact's subscription LINES ───────────
   The refinements of the group must hold on the same line; the anchor then
   counts the matching lines (by subscription) or their distinct orders (by
   purchase). Cancelled and refunded lines are left out — they are kept out of
   revenue and targeting — unless the group filters on order or payment status
   itself, which is how you target them on purpose. */
const SUB_COUNTS = ["subscriptionCount", "purchaseCount"];
const subValue = (line, field) => {
  const raw = field.derive ? field.derive(line) : line[field.tech ?? field.id];
  return typeof raw === "boolean" ? (raw ? "Yes" : "No") : raw;
};
const cmpCount = (n, op, val) => {
  if (val === "" || val == null) return true;
  const x = Number(val);
  return { eq: n === x, neq: n !== x, gt: n > x, gte: n >= x, lt: n < x, lte: n <= x }[op] ?? true;
};
const evalSubscriptions = (contact, filters) => {
  const anchor = filters.find((f) => f.isAnchor);
  const isMetric = (f) => !!getField(f.objId, f.fieldId).metric;
  const refs = filters.filter((f) => !f.isAnchor && !SUB_COUNTS.includes(f.fieldId) && !isMetric(f));
  const metrics = filters.filter((f) => !f.isAnchor && isMetric(f));
  const counts = filters.filter((f) => !f.isAnchor && SUB_COUNTS.includes(f.fieldId));
  const targetsStatus = refs.some((f) => ["lineStatus", "orderStatus", "paymentStatus"].includes(f.fieldId));
  const lines = (contact._fullData?.subscriptions ?? contact.subscriptions ?? [])
    .filter((l) => targetsStatus || !["Cancelled", "Refunded"].includes(l.order_status));
  const matching = lines.filter((l) => refs.every((f) => evalCond(contact, f, (field) => subValue(l, field))));
  const n = { subscriptionCount: matching.length, purchaseCount: new Set(matching.map((l) => l.order_id)).size };
  if (anchor ? !cmpCount(n[anchor.fieldId], anchor.op, anchor.val) : matching.length === 0) return false;
  // Contact metrics (first / last membership date…) span all the contact's lines.
  const metricOk = metrics.every((f) => evalCond(contact, f, (field) => {
    const vals = lines.map((l) => l[field.tech]).filter(Boolean).sort();
    return field.metric === "min" ? vals[0] : vals[vals.length - 1];
  }));
  return metricOk && counts.every((f) => cmpCount(n[f.fieldId], f.op, f.val));
};

/* ── Ticketing and E-commerce: evaluated on the contact's purchase LINES ─────
   Same model as subscriptions: refinements hold on one line, the counts and
   totals are taken over the matching lines. Cancelled lines are left out unless
   the group filters on a status. A field the mock lines don't carry does not
   narrow the result. */
const uniq = (ls, key) => new Set(ls.map((l) => l[key])).size;
const LINE_OBJECTS = {
  ticket: {
    kind: "Ticket",
    read: {
      ticketStatus: "status", ticketCategory: "category", ticketPrice: "priceFormula", eventName: "event",
      eventType: "type", venue: "venue", representationDate: "performance", purchaseDate: "purchaseDate",
      supplier: "salesChannel", price: "price",
      walletPassStatus: "walletPassStatus", walletProvider: "walletProvider", walletInstalledAt: "walletInstalledAt",
    },
    statuses: ["ticketStatus", "orderStatus", "paymentStatus"],
    totals: {
      ticketCount: (ls) => ls.reduce((n, l) => n + (l.quantity ?? 1), 0),
      purchaseCount: (ls) => uniq(ls, "purchaseId"),
      representationCount: (ls) => new Set(ls.map((l) => `${l.event}|${l.performance ?? l.eventDate}`)).size,
      eventCount: (ls) => uniq(ls, "event"),
    },
  },
  order: {
    kind: "E-commerce item",
    read: {
      lineStatus: "status", isGift: "isGift", productName: "product", productBrand: "brand",
      productCategory: "category", productType: "productType", unitPrice: "price", priceExclTax: "priceExclTax",
      purchaseDate: "purchaseDate", orderStatus: "orderStatus", statusDetail: "statusDetail",
      paymentStatus: "paymentStatus", paymentType: "paymentType", coupon: "coupon", orderLocation: "orderLocation",
      orderPeriod: "orderPeriod", supplier: "salesChannel", connector: "connector",
    },
    statuses: ["lineStatus", "orderStatus", "paymentStatus"],
    totals: {
      productCount: (ls) => ls.length,
      purchaseCount: (ls) => uniq(ls, "purchaseId"),
    },
  },
};
const evalLines = (contact, objId, filters) => {
  const def = LINE_OBJECTS[objId];
  const isTotal = (f) => f.fieldId in def.totals;
  const refs = filters.filter((f) => !isTotal(f) && f.fieldId in def.read);
  const targetsStatus = refs.some((f) => def.statuses.includes(f.fieldId));
  const lines = (contact._fullData?.tickets ?? contact.tickets ?? [])
    .filter((l) => l.productType === def.kind && (targetsStatus || l.status !== "Cancelled"));
  const value = (l, field) => {
    const raw = l[def.read[field.id]];
    return typeof raw === "boolean" ? (raw ? "Yes" : "No") : raw;
  };
  const matching = lines.filter((l) => refs.every((f) => evalCond(contact, f, (field) => value(l, field))));
  // The totals: the anchor, and any count or date over the matching lines.
  return filters.filter(isTotal).every((f) => {
    const n = def.totals[f.fieldId](matching);
    return typeof n === "number" ? cmpCount(n, f.op, f.val) : evalCond(contact, f, () => n);
  });
};

const evalBlock = (c, b) => {
  const sub = b.filters.filter((f) => f.objId === "subscription");
  const byLines = Object.keys(LINE_OBJECTS).map((o) => [o, b.filters.filter((f) => f.objId === o)]).filter(([, fs]) => fs.length);
  const results = b.filters.filter((f) => f.objId !== "subscription" && !(f.objId in LINE_OBJECTS)).map((f) => evalCond(c, f));
  if (sub.length) results.push(evalSubscriptions(c, sub));
  byLines.forEach(([o, fs]) => results.push(evalLines(c, o, fs)));
  return b.logic === "OR" ? results.some(Boolean) : results.every(Boolean);
};

const evalSeg = (contacts, seg) => {
  if (!seg || !seg.blocks.length) return contacts;
  return contacts.filter((c) =>
    seg.topLogic === "OR"
      ? seg.blocks.some((b) => evalBlock(c, b))
      : seg.blocks.every((b) => evalBlock(c, b))
  );
};

// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// 18. TABLE
// ─────────────────────────────────────────────────────────────────────────────

// Master column catalogue — the customizer & views reference these by key.
const ALL_COLUMNS = [
  { key: "lastName", label: "Last name", locked: true }, // identity column — always shown, first
  { key: "firstName", label: "First name" },
  { key: "email", label: "Email" },
  { key: "age", label: "Age", align: "right", width: 108 },
  // Label = the field's name in the contact-field referential. ISO in the row
  // (sorts correctly as a string), shown dd/mm/yyyy.
  { key: "birthDate", label: "Birthdate", width: 148 },
  { key: "structure", label: "Structure" },
  { key: "postalCode", label: "Postal code", width: 164 },
  { key: "country", label: "Country", width: 144 },
  { key: "phone", label: "Phone" },
  { key: "gender", label: "Gender" },
  { key: "loyalty", label: "Loyalty" },
  { key: "totalSpending", label: "Total spending", align: "right" },
  { key: "recency", label: "Recency", align: "right", width: 140 }, // days since last purchase, e.g. "49 d."
  { key: "acquisitionSource", label: "Acquisition source" },
];

const DEFAULT_COLUMN_KEYS = ["lastName", "firstName", "email", "age", "birthDate", "structure", "postalCode", "country", "recency"];

// A column config is an ordered list of { key, visible } covering every column.
const DEFAULT_COLUMN_CONFIG = ALL_COLUMNS.map((c) => ({ key: c.key, visible: DEFAULT_COLUMN_KEYS.includes(c.key) }));

// Resolve a config into the ordered, visible column definitions the table renders.
const resolveColumns = (config) =>
  (config ?? DEFAULT_COLUMN_CONFIG)
    .filter((c) => c.visible)
    .map((c) => ALL_COLUMNS.find((a) => a.key === c.key))
    .filter(Boolean);

// ─────────────────────────────────────────────────────────────────────────────
// 19. TOOLBAR
// ─────────────────────────────────────────────────────────────────────────────

const STRUCTURES = [...new Set(CONTACTS.map((c) => c.structure).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ id: name, name }));

const OptionsMenu = ({ disabled = false, selected = new Set() }) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [structureOpen, setStructureOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [consentAddOpen, setConsentAddOpen] = useState(false);
  const [consentRemoveOpen, setConsentRemoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  /* A merge is one pair: the first ticked contact is kept; a second one, when
     ticked, is preselected as the contact to merge. More than two can't merge. */
  const [mergeKeep, mergeOther] = [...selected];

  const STATIC_LISTS = [
    { id: 1, name: "VIP Subscribers", count: 1240 },
    { id: 2, name: "Newsletter — April", count: 8300 },
    { id: 3, name: "VIP Subscribers", count: 1240 },
    { id: 4, name: "Newsletter — April", count: 8300 },
    { id: 5, name: "VIP Subscribers", count: 1240 },
    { id: 6, name: "Newsletter — April", count: 8300 },
    { id: 7, name: "VIP Subscribers", count: 1240 },
    { id: 8, name: "Newsletter — April", count: 8300 },
    { id: 9, name: "VIP Subscribers", count: 1240 },
    { id: 10, name: "Newsletter — April", count: 8300 },
  ];

  const STATIC_CONSENTS = [
    { id: "nl-public", name: "Newsletter Public", count: 18420 },
    { id: "nl-vip", name: "Newsletter VIP & Loges", count: 1284 },
    { id: "activites", name: "Activités partenaires", count: 6890 },
    { id: "sms-promo", name: "SMS Promotions", count: 9210 },
    { id: "wa-billet", name: "WhatsApp Billetterie", count: 540 },
    { id: "analytics", name: "Analytics & tracking", count: 120 },
  ];

  return (
    <>
      {/* Molecules/MenuItem (554:2953) via the shared ActionMenu — this used to
          be a local dropdown on a 6px radius with a brand-blue outline and 32px
          rows, none of which the DS has. */}
      <ActionMenu
        label="Options"
        size="Md"
        align="left"
        width={260}
        disabled={disabled}
        disabledTooltip="Select at least one contact to use these options"
        items={[
          { label: "Export contacts", icon: <Ico.Download s={16} c={DS.textSecondary} />, onClick: () => setExportOpen(true) },
          { label: selected.size > 2 ? "Merge contact records (2 max.)" : "Merge contact records", icon: <Ico.Merge s={16} c={DS.textSecondary} />, onClick: () => setMergeOpen(true), disabled: selected.size > 2 },
          { label: "Add to a list", icon: <Ico.UserPlus s={16} c={DS.textSecondary} />, onClick: () => setAddOpen(true) },
          { label: "Add to a consent", icon: <Ico.UserPlus s={16} c={DS.textSecondary} />, onClick: () => setConsentAddOpen(true) },
          { label: "Remove from a list", icon: <Ico.UserMinus s={16} c={DS.textSecondary} />, onClick: () => setRemoveOpen(true) },
          { label: "Remove from a consent", icon: <Ico.UserMinus s={16} c={DS.textSecondary} />, onClick: () => setConsentRemoveOpen(true) },
          { label: "Associate with a structure", icon: <Ico.Organization s={16} c={DS.textSecondary} />, onClick: () => setStructureOpen(true) },
          { label: "Delete contacts", icon: <Ico.Trash s={16} c={DS.actionDanger} />, onClick: () => setDeleteOpen(true), danger: true },
        ]}
      />

      <ListActionModal mode="add" open={addOpen} lists={STATIC_LISTS} selectedContactIds={[...selected]} onClose={() => setAddOpen(false)} onConfirm={() => { }} />
      <ListActionModal mode="remove" open={removeOpen} lists={STATIC_LISTS} selectedContactIds={[...selected]} onClose={() => setRemoveOpen(false)} onConfirm={() => { }} />
      <ConsentActionModal mode="add" open={consentAddOpen} consents={STATIC_CONSENTS} selectedContactIds={[...selected]} onClose={() => setConsentAddOpen(false)} onConfirm={() => { }} />
      <ConsentActionModal mode="remove" open={consentRemoveOpen} consents={STATIC_CONSENTS} selectedContactIds={[...selected]} onClose={() => setConsentRemoveOpen(false)} onConfirm={() => { }} />
      <MergeContactsModal
        open={mergeOpen}
        onClose={() => setMergeOpen(false)}
        primaryId={mergeKeep}
        secondaryId={mergeOther}
        onConfirm={(merged, removed) => console.log("Merged (simulated):", removed?.id, "into", mergeKeep, merged)}
      />
      <DeleteContactsModal open={deleteOpen} count={selected.size} onClose={() => setDeleteOpen(false)} onConfirm={() => { }} />
      <ExportContactsModal open={exportOpen} onClose={() => setExportOpen(false)} selectedCount={selected.size} />
      <AssociateStructureModal
        open={structureOpen}
        onClose={() => setStructureOpen(false)}
        structures={STRUCTURES}
        selectedCount={selected.size}
        onConfirm={(st) => console.log("Associated with structure (simulated):", st.name)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 21. VIEWS — a view = a saved { filters + column layout + sort }
// ─────────────────────────────────────────────────────────────────────────────

const clone  = (x) => JSON.parse(JSON.stringify(x));
const idless = (k, v) => (k === "id" ? undefined : v);
const segSig = (seg) => JSON.stringify(seg ?? makeSeg(), idless);

// Serialize a view config for dirty detection (ignore volatile block/filter ids).
const configSignature = (cfg) =>
  JSON.stringify({ seg: segSig(cfg.segment), sortKey: cfg.sortKey, sortDir: cfg.sortDir, columns: cfg.columns });

const segHasFilters = (seg) => (seg?.blocks ?? []).some((b) => b.filters?.length);

// Turn a single filter condition into a readable label, e.g. "Age at least 18".
const opLabel = (objId, fieldId, op) => {
  const field = getField(objId, fieldId);
  const list = OPS[field.type] ?? OPS.string;
  return (list.find((o) => o.v === op) || ANCHOR_OPS.find((o) => o.v === op) || { l: op }).l;
};
const describeFilter = (f) => {
  if (f.isAnchor) {
    const lbl = OBJECT_ANCHORS[f.objId]?.levels?.[f.anchorLevel]?.[f.anchorPolarity]?.label;
    if (lbl) return lbl;
  }
  const field = getField(f.objId, f.fieldId);
  const ol = opLabel(f.objId, f.fieldId, f.op);
  if (noValue(f.op)) return `${field.label} ${ol}`;
  const val = Array.isArray(f.val) ? f.val.join(", ") : (f.val ?? "");
  return `${field.label} ${ol}${val !== "" ? ` ${val}` : ""}`.trim();
};
const describeSeg = (seg) => (seg?.blocks ?? []).flatMap((b) => (b.filters ?? []).map(describeFilter));

/* The readable criteria a list record shows — one row per filter, with the
   logic that joins it to the previous one ("Where" for the first). */
const criteriaOfSeg = (seg) => (seg?.blocks ?? []).flatMap((b, bi) => (b.filters ?? []).map((f, fi) => {
  const logic = bi === 0 && fi === 0 ? "Where" : (fi === 0 ? seg.topLogic : b.logic) === "OR" ? "Or" : "And";
  if (f.isAnchor) return { logic, field: describeFilter(f), op: "", value: "" };
  return {
    logic,
    field: getField(f.objId, f.fieldId).label,
    op: opLabel(f.objId, f.fieldId, f.op),
    value: noValue(f.op) ? "" : Array.isArray(f.val) ? f.val.join(", ") : String(f.val ?? ""),
  };
}));

// Human-readable, per-facet diff between the live config and the saved view.
const diffConfig = (cur, saved) => {
  const changes = [];
  if (segSig(cur.segment) !== segSig(saved.segment)) {
    const curF = describeSeg(cur.segment);
    const savF = describeSeg(saved.segment);
    savF.filter((d) => !curF.includes(d)).forEach((d) => changes.push({ facet: "filters", label: d, kind: "remove" }));
    curF.filter((d) => !savF.includes(d)).forEach((d) => changes.push({ facet: "filters", label: d, kind: "add" }));
  }
  if (JSON.stringify(cur.columns) !== JSON.stringify(saved.columns)) {
    const visNow = cur.columns.filter((c) => c.visible).map((c) => c.key);
    const visSaved = saved.columns.filter((c) => c.visible).map((c) => c.key);
    const label = JSON.stringify(visNow) !== JSON.stringify(visSaved)
      ? `${visNow.length} column${visNow.length !== 1 ? "s" : ""} shown`
      : "columns reordered";
    changes.push({ facet: "columns", label });
  }
  if (cur.sortKey !== saved.sortKey || cur.sortDir !== saved.sortDir) changes.push({ facet: "sort", label: "sort changed" });
  return changes;
};

const INITIAL_VIEWS = [
  {
    id: "all", name: "All contacts", standard: true,
    config: { segment: makeSeg(), sortKey: "lastName", sortDir: "asc", columns: DEFAULT_COLUMN_CONFIG },
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 22. PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default function ContactsPage({ selectedContact, setSelectedContact }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Arriving from an Insight card's "Open as segment": the card's filters are
  // pre-filled and the card's count is shown (contacts.json is only a sample).
  const fromCard = location.state?.fromCard ?? null;
  const segFromCard = () => ({
    topLogic: "AND",
    blocks: [{
      id: uid(), logic: "AND",
      filters: [
        makeDefaultAnchorFilter("subscription", uid),
        ...fromCard.conditions.map((c) => ({ id: uid(), objId: "subscription", fieldId: "subscriptionTitle", op: "contains", val: c, isAnchor: false })),
      ],
    }],
  });

  /* Arriving from a list record's "Update list criteria": the builder opens on
     that list's filters, and its footer saves back to the list or as a new one. */
  const [editingList] = useState(() => location.state?.listCriteria ?? null);
  const [confirmUpdate, setConfirmUpdate] = useState(false);
  const createdListRef = useRef(null);

  const [builderOpen, setBuilderOpen] = useState(() => !!editingList || !!fromCard);
  const [segment, setSegment] = useState(() => (editingList ? clone(editingList.segment) : fromCard ? segFromCard() : makeSeg()));
  const [applied, setApplied] = useState(() => (editingList ? clone(editingList.segment) : null));
  const isDirty = JSON.stringify(segment) !== JSON.stringify(applied ?? makeSeg());

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filterModalTargetBlockId, setFilterModalTargetBlockId] = useState(null);

  const { topLogic, blocks } = segment;
  const setTopLogic = (l) => setSegment((s) => ({ ...s, topLogic: l }));
  const setBlocks = (fn) => setSegment((s) => ({ ...s, blocks: fn(s.blocks) }));
  const removeBlock = (id) => setBlocks((bs) => bs.filter((b) => b.id !== id));
  const patchBlock = (id, p) => setBlocks((bs) => bs.map((b) => b.id === id ? { ...b, ...(typeof p === "function" ? p(b) : p) } : b));

  const handleApply = () => { setApplied(JSON.parse(JSON.stringify(segment))); setSelected(new Set()); setPage(1); };
  const handleCancel = () => { setSegment(applied ? JSON.parse(JSON.stringify(applied)) : makeSeg()); if (!editingList) setBuilderOpen(false); };

  const backToList = (state) => navigate("/lists-v3", { state: state ?? { openList: editingList.id } });
  // Saving from a list works on the SEARCHED filters: pending edits must be run
  // through Search first, and Update also needs them to differ from the list's.
  const searched = !isDirty && segHasFilters(applied);
  const canUpdateList = !!editingList && searched && segSig(applied) !== segSig(editingList.segment);
  const updateList = () => backToList({
    listUpdated: { id: editingList.id, segment: clone(applied), criteria: criteriaOfSeg(applied) },
  });

  const openFilterModal = (blockId) => { setFilterModalTargetBlockId(blockId); setFilterModalOpen(true); };

  const handleFilterModalSelect = (uc) => {
    const rawFilters = uc.filters
      ? uc.filters.map(f => ({ id: uid(), ...f }))
      : (() => {
        const anchorFilter = makeDefaultAnchorFilter(uc.filter?.objId, uid);
        if (anchorFilter) return [anchorFilter];
        return [{ id: uid(), ...uc.filter, isAnchor: false }];
      })();
    setBlocks((bs) => bs.map((b) => b.id === filterModalTargetBlockId ? { ...b, filters: [...b.filters, ...rawFilters] } : b));
  };

  const [search, setSearch] = useState("");
  const [showAnonymized, setShowAnonymized] = useState(true);
  const [sortKey, setSortKey] = useState("lastName");
  const [sortDir, setSortDir] = useState("asc");
  const [selected, setSelected] = useState(new Set());
  const [page, setPage] = useState(1);
  const [showCreateSidebar, setShowCreateSidebar] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);

  // ── Views & columns ────────────────────────────────────────────────────────
  const [views, setViews] = useState(INITIAL_VIEWS);
  const [activeViewId, setActiveViewId] = useState("all");
  const [columns, setColumns] = useState(() => clone(DEFAULT_COLUMN_CONFIG));
  const [viewModal, setViewModal] = useState(null); // null | { mode: "create" | "rename", id? }

  const currentConfig = { segment: applied ?? makeSeg(), sortKey, sortDir, columns };
  const activeView = views.find((v) => v.id === activeViewId);
  const viewDirty = activeView ? configSignature(currentConfig) !== configSignature(activeView.config) : false;
  const viewChanges = activeView && viewDirty ? diffConfig(currentConfig, activeView.config) : [];

  // Summary of the live configuration (for the view-name hover card).
  const filterDescs = describeSeg(currentConfig.segment);
  const nCols = columns.filter((c) => c.visible).length;
  const sortLabel = ALL_COLUMNS.find((c) => c.key === sortKey)?.label ?? sortKey;
  const viewSetup = [
    ...(filterDescs.length
      ? filterDescs.map((d) => ({ facet: "filters", label: d }))
      : [{ facet: "filters", label: "No filters", muted: true }]),
    { facet: "columns", label: `${nCols} column${nCols !== 1 ? "s" : ""} shown` },
    { facet: "sort", label: `Sorted by ${sortLabel} (${sortDir === "asc" ? "A→Z" : "Z→A"})` },
  ];

  const applyView = (id) => {
    const v = views.find((x) => x.id === id);
    if (!v) return;
    const c = v.config;
    setSegment(clone(c.segment));
    setApplied(segHasFilters(c.segment) ? clone(c.segment) : null);
    setSortKey(c.sortKey);
    setSortDir(c.sortDir);
    setColumns(clone(c.columns));
    setActiveViewId(id);
    setBuilderOpen(segHasFilters(c.segment)); // show the view's filters when it has any
    setSelected(new Set());
    setPage(1);
  };

  const createView = (name) => {
    const id = "view-" + uid();
    setViews((vs) => [...vs, { id, name, standard: false, config: clone(currentConfig) }]);
    setActiveViewId(id);
  };
  const saveViewChanges = () => setViews((vs) => vs.map((v) => (v.id === activeViewId ? { ...v, config: clone(currentConfig) } : v)));
  const revertView = () => { if (activeView) applyView(activeView.id); };
  const renameView = (id, name) => setViews((vs) => vs.map((v) => (v.id === id ? { ...v, name } : v)));
  const deleteView = (id) => { setViews((vs) => vs.filter((v) => v.id !== id)); if (activeViewId === id) applyView("all"); };

  const handleSort = (key) => {
    if (key === sortKey) setSortDir((d) => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
  };

  const filtered = evalSeg(CONTACTS, applied).filter((c) => {
    if (!showAnonymized && c.anonymized) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (c.firstName ?? "").toLowerCase().includes(q)
      || (c.lastName ?? "").toLowerCase().includes(q)
      || (c.email ?? "").toLowerCase().includes(q)
      || (c.structure ?? "").toLowerCase().includes(q);
  });

  const sorted = [...filtered].sort((a, b) => {
    const d = sortDir === "asc" ? 1 : -1;
    // Empty values (no purchase → no recency) always go last, whatever the direction.
    const aNone = a[sortKey] == null || a[sortKey] === "";
    const bNone = b[sortKey] == null || b[sortKey] === "";
    if (aNone || bNone) return aNone === bNone ? 0 : aNone ? 1 : -1;
    // Numbers compare as numbers (as text, €1,500 would sort before €208).
    if (typeof a[sortKey] === "number" && typeof b[sortKey] === "number") return (a[sortKey] - b[sortKey]) * d;
    const av = String(a[sortKey] ?? "").toLowerCase();
    const bv = String(b[sortKey] ?? "").toLowerCase();
    return av < bv ? -d : av > bv ? d : 0;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageData = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Selection is owned by <Table/> now — it reports the full id array back and
  // this page keeps it as a Set (the rest of the page reads `selected.size`).

  const handleContactClick = (c) => { setSelectedContact(c._fullData ?? c); navigate(`/contacts/${c.id}`); };

  const startSegmentation = () => {
    // Editing a view that already has filters → open the builder on those filters
    // (don't wipe them). Otherwise start a fresh filter block.
    if (segHasFilters(applied)) {
      setSegment(clone(applied));
      setBuilderOpen(true);
      return;
    }
    const emptyBlock = makeBlock();
    setBlocks(() => [emptyBlock]);
    setBuilderOpen(true);
    openFilterModal(emptyBlock.id);
  };

  return (
    <div style={{ fontFamily: DS.ff, minHeight: "100%", display: "flex", flexDirection: "column" }}>

      <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>

        {/* Page header — transparent, aligned with content */}
        <PageHeader
          title="Contacts"
          // The DS count line, in PageHeader's `meta` slot. CONTACTS, not the
          // filtered set: "in total" means the whole base, so a segmentation
          // must not move this number.
          meta={`${CONTACTS.length.toLocaleString("en-US").replace(/,/g, " ")} contact${CONTACTS.length === 1 ? "" : "s"} in total`}
          actions={<>
            <Btn type="Primary" iconLeft={<Ico.Filter s={16} c={DS.surfaceCanvas} />} disabled={builderOpen} onClick={startSegmentation}>{segHasFilters(applied) ? "Edit filters" : "Start segmentation"}</Btn>
            <Btn type="Secondary" iconLeft={<Ico.Plus c={DS.actionPrimary} />} onClick={() => setShowCreateSidebar(true)}>Add a contact</Btn>
          </>}
        />

        {fromCard && (
          <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: 8, background: DS.brandPrimarySubtle, border: `1px solid ${DS.borderDefault}`, ...TY.bodySm, fontFamily: DS.ff, color: DS.textDefault }}>
            <Ico.Chart s={16} c={DS.actionPrimary} />
            <span style={{ flex: 1 }}>
              From card: <b>{fromCard.title}</b> · {Number(fromCard.count).toLocaleString("en-US")} contacts. The card's filters are filled in below; the rows are sample data.
            </span>
            <Btn type="Ghost" size="Sm" onClick={() => navigate("/insights")}>Back to Insights</Btn>
          </div>
        )}

        {/* Views tab bar */}
        <div style={{ padding: '24px 0' }}>
          <ViewsBar
            views={views}
            activeViewId={activeViewId}
            dirty={viewDirty}
            changes={viewChanges}
            setup={viewSetup}
            onSelect={applyView}
            onCreate={() => setViewModal({ mode: "create" })}
            onRevert={revertView}
            onSaveChanges={saveViewChanges}
            onSaveAsNew={() => setViewModal({ mode: "create" })}
            onRename={(id) => setViewModal({ mode: "rename", id })}
            onDelete={deleteView}
          />
        </div>



        {/* List context — the builder is editing a list's criteria */}
        {editingList && (
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginBottom: 12, padding: "12px 16px",
            borderRadius: DS.radiusLg, border: `1px solid ${DS.borderDefault}`, background: DS.feedbackInfoBg,
          }}>
            <span style={{
              width: 32, height: 32, flexShrink: 0, borderRadius: DS.radiusMd, background: DS.surfaceCanvas,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Ico.List s={16} c={DS.actionPrimary} />
            </span>
            <span style={{ flex: 1, minWidth: 0, ...TY.bodySm, color: DS.textDefault, fontFamily: DS.ff }}>
              You are editing the criteria of <strong style={{ fontWeight: 600 }}>{editingList.name}</strong>.
              <br />
              Update this list, or save these filters as a new list.
            </span>
            <Btn type="Tertiary" size="Sm" iconLeft={<Ico.ArrowBack s={16} c={DS.actionPrimary} />} onClick={() => backToList()}>Back to list</Btn>
          </div>
        )}

        {/* Segment builder */}
        {builderOpen && (
          <div style={{ backgroundColor: DS.surfaceCanvas, border: `1px solid ${DS.borderDefault}`, borderRadius: 8, overflow: "visible" }}>
            <div style={{ padding: "16px 24px", display: "flex", flexDirection: "column", gap: 0 }}>
              {blocks.map((block, i) => (
                <FilterBlock
                  key={block.id} block={block} idx={i}
                  topLogic={topLogic} onTopLogicChange={setTopLogic}
                  onPatchBlock={(p) => patchBlock(block.id, p)}
                  onRemoveBlock={() => removeBlock(block.id)}
                  onOpenFilterModal={openFilterModal}
                  isLastBlock={i === blocks.length - 1}
                  isOnlyBlock={blocks.length === 1}
                  onAddBlock={() => { const b = makeBlock(); setBlocks((bs) => [...bs, b]); openFilterModal(b.id); }}
                />
              ))}
            </div>
            {/* Footer shares the panel's surfaceCanvas — a subtle fill here read as
                a separate grey band. Separator matches the FilterBlock header rule
                above it: 1px solid borderDefault. */}
            <div style={{ display: "flex", alignItems: "center", padding: "8px 24px 16px", background: DS.surfaceCanvas, gap: 8, borderRadius: "0 0 8px 8px" }}>
              {editingList ? (
                <>
                  {/* List actions on the left, where "Create a list" sits in the
                      normal builder; search actions stay on the right. */}
                  <Btn type="Secondary" disabled={!searched} onClick={() => setCreateListOpen(true)}>Save as a new list</Btn>
                  <Btn type="Primary" disabled={!canUpdateList} onClick={() => setConfirmUpdate(true)}>Update list</Btn>
                  <div style={{ flex: 1 }} />
                  <Btn type="Tertiary" disabled={!isDirty} onClick={handleCancel}>Cancel</Btn>
                  <Btn type="Secondary" disabled={!isDirty} onClick={handleApply}>Search</Btn>
                </>
              ) : (
                <>
                  <Btn type="Primary" iconLeft={<Ico.List c={DS.surfaceCanvas} />} onClick={() => setCreateListOpen(true)}>Create a list</Btn>
                  <div style={{ flex: 1 }} />
                  <Btn type="Tertiary" disabled={!isDirty} onClick={handleCancel}>Cancel</Btn>
                  <Btn type="Secondary" disabled={!isDirty} onClick={handleApply}>Search</Btn>
                </>
              )}
            </div>
          </div>
        )}

        {/* Result bar */}
        {(builderOpen || applied) && (
          <div style={{ margin: "10px 32px 0", padding: "8px 16px", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 400, color: DS.textStrong, fontFamily: DS.ff }}>
              <strong style={{ color: DS.actionPrimary }}>{sorted.length}</strong> contact{sorted.length !== 1 ? "s" : ""}
            </span>
            {/* DS Atoms/Badge — was hand-rolled at 11px; the atom is labelMd 12/16/500. */}
            {applied && <Badge tone="success">Segmented</Badge>}
            {applied && (
              <span style={{ marginLeft: "auto" }}>
                <SendToMenu segmentName={describeSeg(applied).join(" · ") || "Segment"} count={sorted.length} />
              </span>
            )}
            {selected.size > 0 && <Badge>{selected.size} selected</Badge>}
          </div>
        )}

        {/* Add filter modal */}
        <AddFilterModal open={filterModalOpen} onClose={() => setFilterModalOpen(false)} onSelect={handleFilterModalSelect} />

        {/* Table — shared DS component (Figma `Table / Contacts` 2052:38194).
            Toolbar, header, rows and pagination all live inside one shell now;
            the three separately-bordered blocks this replaced were faking it. */}
        <div>
          <Table
            columns={resolveColumns(columns).map((c) => ({
              key: c.key,
              label: c.label,
              type: c.align === "right" ? "number" : "text",
              // Short-value columns get a fixed width so the identity columns keep room.
              width: c.width,
            }))}
            // Many columns: scroll sideways rather than crush every header.
            minColumnWidth={160}
            rows={pageData}
            rowId={(c) => c.id}
            cell={(c, key) => (CELL_FORMAT[key] ? CELL_FORMAT[key](c) : c[key] ?? "—")}
            selectable
            selected={[...selected]}
            onSelectedChange={(ids) => setSelected(new Set(ids))}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSort}
            actions={(c) => (
              <IconBtn
                type="Secondary"
                size="Small"
                icon={<Ico.Eye s={16} c={DS.actionPrimary} />}
                onClick={() => handleContactClick(c)}
                title="View profile"
              />
            )}
            toolbar={{
              columnConfig: (
                <ColumnCustomizer config={columns} allColumns={ALL_COLUMNS}
                  defaultConfig={DEFAULT_COLUMN_CONFIG} onChange={setColumns} />
              ),
              leftExtra: (
                <Toggle
                  on={showAnonymized}
                  onChange={setShowAnonymized}
                  label={<span style={{ ...TY.labelMd, color: DS.textSecondary, fontFamily: DS.ff, whiteSpace: "nowrap" }}>Show anonymized contacts</span>}
                />
              ),
              options: <OptionsMenu disabled={selected.size === 0} selected={selected} />,
              search,
              onSearchChange: (v) => { setSearch(v); setPage(1); },
            }}
            page={page - 1}
            pages={totalPages}
            setPage={(p) => setPage(p + 1)}
            total={sorted.length}
            pageSize={PAGE_SIZE}
            emptyState={(
              <div style={{ padding: 40, textAlign: "center", ...TY.bodySm, color: DS.textMuted, fontFamily: DS.ff }}>
                No contacts match this segmentation
              </div>
            )}
          />
        </div>

      </div>

      {/* The same form the contact record edits with, in create mode — one set
          of fields and labels for one object, rather than a second hand-rolled
          sidebar that drifts from it. */}
      <ContactFormDrawer
        mode="create"
        open={showCreateSidebar}
        onClose={() => setShowCreateSidebar(false)}
        onSave={() => setShowCreateSidebar(false)}
      />

      <CreateListModal
        open={createListOpen}
        onClose={() => {
          setCreateListOpen(false);
          // Saved as a new list from a list's criteria → open that new list.
          if (editingList && createdListRef.current) backToList({ listCreated: createdListRef.current });
        }}
        contactCount={sorted.length}
        segment={applied ?? segment}
        onCreated={(list) => {
          if (editingList) createdListRef.current = { ...list, criteria: criteriaOfSeg(list.segment) };
          else console.log("Created list (simulated):", list);
        }}
      />

      {editingList && confirmUpdate && (
        <ConfirmDialog
          title="Update list criteria?"
          body={`“${editingList.name}” will use these filters. Contacts that no longer match leave the list at its next update.`}
          confirmLabel="Update list"
          confirmIcon={null}
          onConfirm={updateList}
          onCancel={() => setConfirmUpdate(false)}
        />
      )}


      <ViewModal
        key={viewModal ? viewModal.mode + (viewModal.id ?? "") : "closed"}
        open={!!viewModal}
        mode={viewModal?.mode ?? "create"}
        initialName={viewModal?.mode === "rename" ? (views.find((v) => v.id === viewModal.id)?.name ?? "") : ""}
        onClose={() => setViewModal(null)}
        onSubmit={(name) => { if (viewModal?.mode === "rename") renameView(viewModal.id, name); else createView(name); }}
      />
    </div>
  );
}