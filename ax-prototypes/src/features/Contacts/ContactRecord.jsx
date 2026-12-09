/**
 * ContactRecord — /contacts/:id
 *
 * Rebuilt 2026-09 to the Figma design "Fiche contact — Variante 1" (2052:42310)
 * https://www.figma.com/design/nIMtO7v8dDamI8b2vnMcRc/Arenametrix-DS--WIP-?node-id=2065-40250
 *
 * Shape:
 *   Page header    Organisms/PageHeader Type=Contact (2053:449) — the shared
 *                  DS card: surfaceHeader, Avatar 64, status, dot-separated
 *                  details, actions right. (The "Fiche contact" mockup showed a
 *                  flush bespoke band instead; the DS component wins.)
 *   Body           main column (flex) + 280px right rail
 *     main         Metrics (a 2-page KPI Carousel) · Tabs · transactions
 *                  table · notes (read-only) + events map
 *                  The table's columns are configurable PER TAB (shared
 *                  ColumnCustomizer in the DS TableToolbar slot). Purchase
 *                  history is one row per TICKET; tickets of one booking are
 *                  marked as a group rather than nested under a parent row.
 *     rail         6 collapsible sections, aligned on the DS rail 2052:42366
 *                  (blue section titles, 14/20 boxes); every field is
 *                  label-over-value — see the note on RailRow
 *
 * DS components reused: PageHeader (Type=Contact — which supplies the Avatar,
 *   status and details) · Btn · KpiCard · Badge ·
 *   Table (+ its Cell matrix and PaginationBar). Notes are read-only here (written in ContactFormDrawer).
 *
 * MISSING — rendered as a shared <Placeholder/> box so the gap stays visible
 * (design-prototypes §0.6 — build-vs-placeholder is the PM's call):
 *   · Maps / Full Map — used by this screen but NOT on any DS component page
 * (Molecules/Tab 465:93 and Molecules/CarouselDots 1973:6506 were placeheld here
 * too; `components/Tabs.jsx` and `components/Carousel.jsx` implement them now,
 * so the tab bar and the metrics pager are the real components.)
 * The right-rail accordion has no DS node either, so it is composed here from
 * tokens rather than placeheld — it is layout, not a component.
 *
 * `Kpi.jsx` now implements all three DS KPI Card types, so the two metric slots
 * use the type that matches their data: Donut for the purchase split (total in
 * the centre, spend by category around it, loyalty + recency on the note line)
 * and Progress for campaign engagement (received / opened / clicked rates, all
 * against campaigns sent, plus the muted count row the DS uses for a total).
 */
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import contactsData from "../../../contacts.json";
import { DS, TY } from "../../utils/designSystem";
import Ico from "../../utils/icons";
import { Btn } from "../../components/Btn";
import { Badge, RemovableChip } from "../../components/Tag";
import { Checkbox } from "../../components/Controls";
import IconBtn from "../../components/Iconbtn";
import Modal from "../../components/Modal";
import EntityPicker from "../../components/EntityPicker";
import ContactFormDrawer from "./ContactFormDrawer";
import { TENANT_LISTS } from "./tenantLists";
import { TENANT_CONSENTS } from "./tenantConsents";
import MergeContactsModal from "./MergeContactsModal";
import ActionMenu from "../../components/ActionMenu";
import KpiCard from "../../components/Kpi";
import Table from "../../components/Table";
import Tabs from "../../components/Tabs";
import Carousel from "../../components/Carousel";
import ColumnCustomizer from "../../components/ColumnCustomizer";
import Placeholder from "../../components/Placeholder";
import PageHeader from "../../components/PageHeader";
import { purchasedTickets, receivedTickets } from "../../utils/beneficiaries";
import { walletFor } from "../../utils/walletPasses";
import { Tooltip } from "../../components/Tooltip";

const PAGE_SIZE = 10;
/* The mock dataset is anchored to a fixed "now" so recency labels stay stable. */
const TODAY = new Date("2026-06-05T00:00:00");
/* The loyalty window. Declared up here with TODAY, not next to the metrics that
   read it: RFM_DIMS below runs at module-evaluation
   time, so a later `const` would sit in the temporal dead zone and throw on
   import — which a build cannot catch, because a build never runs the module. */
const LOYALTY_MONTHS = 36;

const formatDate = (s) => {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB");
};
/* Date + 24h time, for the campaign timestamps: "15/05/2023 09:24". */
const formatDateTime = (s) => {
  if (!s) return "—";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.toLocaleDateString("en-GB")} ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};
const formatCurrency = (a, currency = "EUR") =>
  a == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(a);
const formatStatus = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : "—");
const pctOf = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);
const isCancelled = (status) => String(status).toLowerCase().startsWith("cancel");
/* Status chips were all painted feedbackSuccess, so a cancelled line rendered
   green. Tone follows the value now. */
const statusTone = (status) => {
  const v = String(status).toLowerCase();
  if (v.startsWith("cancel")) return DS.feedbackDanger;
  if (v.startsWith("partly")) return DS.feedbackWarning;
  return DS.feedbackSuccess;
};

/* How long ago, in human terms — used for purchase recency. */
const sinceLabel = (iso) => {
  if (!iso) return "never";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "never";
  const days = Math.max(0, Math.round((TODAY - then) / 86400000));
  if (days < 31) return `${days}d ago`;
  const months = Math.round(days / 30.44);
  return months < 24 ? `${months} mo ago` : `${Math.round(months / 12)} yr ago`;
};

/* ── Purchase metrics ───────────────────────────────────────────────────────
   Spend split by what was bought, plus the two facts the donut's note line
   carries: loyalty (purchases inside the 36-month window) and recency (time
   since the last one). Cancelled tickets count as neither spend nor purchase.
   Tickets group by `type` (Concert, Exposition, …), contributions by `category`
   (Abonnement, Don, …); the long tail past four slices folds into "Other" so the
   legend stays readable. */
function purchaseMetrics(contact) {
  const since = new Date(TODAY);
  since.setMonth(since.getMonth() - LOYALTY_MONTHS);

  const items = [
    ...(contact.tickets || [])
      .filter((t) => !isCancelled(t.status))
      .map((t) => ({ date: t.purchaseDate, label: t.type || "Tickets", amount: t.total ?? 0 })),
    ...(contact.contributions || [])
      .map((c) => ({ date: c.purchaseDate, label: c.category || "Contributions", amount: c.amount ?? 0 })),
  ];

  const total = items.reduce((sum, it) => sum + it.amount, 0);
  const inWindow = items.filter((it) => it.date && new Date(it.date) >= since);
  const lastDate = items.reduce((max, it) => (it.date && (!max || it.date > max) ? it.date : max), null);

  const byLabel = new Map();
  items.forEach((it) => byLabel.set(it.label, (byLabel.get(it.label) ?? 0) + it.amount));
  // A zero-value group (a free ticket, a €0 line) would render a legend row with
  // no arc behind it — drop it rather than show a dot for nothing.
  const ranked = [...byLabel.entries()].map(([label, value]) => ({ label, value }))
    .filter((g) => g.value > 0)
    .sort((a, b) => b.value - a.value);
  const segments = ranked.length > 5
    ? [...ranked.slice(0, 4), { label: "Other", value: ranked.slice(4).reduce((sum, r) => sum + r.value, 0) }]
    : ranked;

  return {
    total, segments, count: items.length, countInWindow: inWindow.length,
    lastDate, currency: contact.stats?.totalSpending?.currency || "EUR",
  };
}

/* ── Baskets ─────────────────────────────────────────────────────────────────
   A basket is one checkout. The Purchase history table is flat (one row per
   ticket) but the metrics still count PURCHASES, not lines — loyalty and average
   basket would both be wrong if a three-item order counted as three. Item lines
   within a basket are unique on event + category + price + status, so identical
   lines merge and their quantities add up.
   Baskets come from `purchaseId`; where the data has none, lines bought on the
   same day are one basket. */
const itemKey = (t) => [t.event, t.category || t.type, t.price, t.status].join("§");

function buildPurchases(tickets = []) {
  const baskets = new Map();
  tickets.forEach((t) => {
    const bid = t.purchaseId || `date-${t.purchaseDate}`;
    if (!baskets.has(bid)) baskets.set(bid, { id: bid, reference: t.purchaseNumber || "—", purchaseDate: t.purchaseDate, lines: new Map() });
    const b = baskets.get(bid);
    const k = itemKey(t);
    const prev = b.lines.get(k);
    if (prev) {
      prev.quantity += t.quantity ?? 0;
      prev.total += t.total ?? 0;
    } else {
      b.lines.set(k, {
        event: t.event, category: t.category || t.type, eventDate: t.eventDate,
        price: t.price ?? 0, status: t.status, quantity: t.quantity ?? 0, total: t.total ?? 0,
      });
    }
  });

  return [...baskets.values()]
    .map((b) => {
      const items = [...b.lines.values()];
      const live = items.filter((i) => !isCancelled(i.status));
      const events = [...new Set(items.map((i) => i.event).filter(Boolean))];
      return {
        id: b.id,
        reference: b.reference,
        purchaseDate: b.purchaseDate,
        items,
        event: events.length === 1 ? events[0] : `${events.length} events`,
        quantity: items.reduce((sum, i) => sum + i.quantity, 0),
        // A cancelled line is not money, so it does not count toward the basket
        // total — a fully cancelled basket totals 0 and carries a Cancelled chip.
        total: live.reduce((sum, i) => sum + i.total, 0),
        status: live.length === 0 ? "Cancelled" : live.length === items.length ? "Sold" : "Partly cancelled",
      };
    })
    .sort((a, b) => String(b.purchaseDate || "").localeCompare(String(a.purchaseDate || "")));
}

/* ── Consumption metrics ─────────────────────────────────────────────────────
   The purchase-behaviour figures a CRM actually reads a contact by. Each one is
   plotted against the WHOLE CONTACT BASE rather than a target: the track runs
   from the base minimum to the base maximum and the fill marks where this
   contact falls. So the bar answers "heavy or light buyer, recent or lapsed,
   compared with everyone else" — a single contact's 49 days means nothing until
   you know the base runs 12 to 900.

   That is the reading of the reference chart ("Données de consommations
   moyennes", min → max base contacts). Six of its nine measures are kept — the
   ones that are not restatements of each other: average price, max price and
   total tickets all fall out of the basket figures already shown.

   Note the bar is positional, NOT a judgement: a long Recency bar means "bought
   longer ago than most", which is bad news, while a long Total spent bar is good
   news. Both are brand/primary — colouring them by sentiment would need a rule
   per metric that the DS does not have. */
/* RFM — Recency / Frequency / Monetary, the classic read of purchase behaviour.
   Each row is the contact's own figure plus a grey caption saying what it
   counts. A contact who never bought shows "Never" for recency. */
const RFM_DIMS = [
  { key: "recency", label: "Recency", Icon: Ico.Clock,
    value: (v) => (v == null ? "—" : `${Math.round(v)}`),
    caption: (v) => (v == null ? "no purchase yet" : `${Math.round(v) === 1 ? "day" : "days"} since last order`) },
  { key: "loyalty", label: "Frequency", Icon: Ico.Refresh,
    value: (v) => `${v}`,
    caption: (v) => `${v === 1 ? "purchase" : "purchases"} in the last ${LOYALTY_MONTHS} months` },
  { key: "total",   label: "Monetary value", Icon: Ico.Wallet,
    // Whole units: the tile is narrow and the cents add nothing at this scale.
    value: (v, cur) => new Intl.NumberFormat("en-GB", { style: "currency", currency: cur || "EUR", maximumFractionDigits: 0 }).format(v),
    caption: () => "total spent" },
];

function consumptionMetrics(contact) {
  const purchases = buildPurchases(contact.tickets || []).filter((p) => p.status !== "Cancelled");
  const since = new Date(TODAY);
  since.setMonth(since.getMonth() - LOYALTY_MONTHS);

  const lines = (contact.tickets || []).filter((t) => !isCancelled(t.status));
  const last = lines.reduce((max, t) => (t.purchaseDate && (!max || t.purchaseDate > max) ? t.purchaseDate : max), null);
  const total = lines.reduce((sum, t) => sum + (t.total ?? 0), 0);
  const n = purchases.length;

  return {
    recency: last ? Math.max(0, (TODAY - new Date(last)) / 86400000) : null,
    loyalty: purchases.filter((p) => p.purchaseDate && new Date(p.purchaseDate) >= since).length,
    total,
    basket: n > 0 ? total / n : 0,
  };
}

/* The consent action history, grouped per consent. Inside a consent the newest
   action is on top — that row IS the consent's current state, and the rows under
   it are how it got there. Consents themselves are ordered by whichever changed
   most recently, so the one that just moved is the one you see first. */
function buildConsentRows(history = []) {
  const byConsent = new Map();
  history.forEach((a) => {
    const key = a.consent || "—";
    if (!byConsent.has(key)) byConsent.set(key, []);
    byConsent.get(key).push(a);
  });

  return [...byConsent.entries()]
    .map(([consent, actions]) => ({
      consent,
      actions: [...actions].sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    }))
    .sort((a, b) => String(b.actions[0]?.date || "").localeCompare(String(a.actions[0]?.date || "")))
    .flatMap((group) => group.actions)
    .map((a, i) => ({
      id: `k${i}`,
      consent: a.consent || "—",
      _raw: { consent: a.consent || "", date: +new Date(a.date || 0),
              origin: a.origin || "", action: a.action || "" },
      cells: {
        consent: a.consent || "—",
        date: formatDate(a.date),
        origin: a.origin || "—",
        action: {
          label: a.action || "—",
          // Opt-in is the permissive state, opt-out the restrictive one — the
          // pair reads at a glance only if the tones differ.
          tone: String(a.action).toLowerCase().startsWith("opt-in")
            ? DS.feedbackSuccess : DS.feedbackDanger,
        },
      },
    }));
}

/* ── Lists ───────────────────────────────────────────────────────────────────
   Every list in the tenant, and how membership is decided:
     dynamic — the list is a rule, so a contact enters and leaves it on its own
               and cannot be taken off by hand
     static  — the list is a hand-picked set, so a contact can be added to it or
               removed from it
   That distinction is the whole point of the drawer: it decides which chips
   carry a cross and which lists the search is allowed to add. */
const listType = (name) => TENANT_LISTS.find((l) => l.name === name)?.type ?? "static";

/* The membership drawer. Dynamic lists are shown but cannot be removed; static
   ones carry a cross. The search covers the whole tenant, and offers only the
   static lists for adding — a dynamic list is a rule, so putting a contact in
   one by hand would be a contradiction rather than a permission. */
function ListsDrawer({ open, onClose, value, onSave }) {
  const [draft, setDraft] = useState(value);
  const [wasOpen, setWasOpen] = useState(false);

  if (open !== wasOpen) {            // render-time reset on open, no effect needed
    setWasOpen(open);
    if (open) setDraft(value);
  }

  /* Only STATIC lists are offered. A dynamic list is a rule the contact matches
     or does not, so there is nothing to pick — showing them greyed made the menu
     longer without making it more useful. */
  /* Sizes are left off here on purpose: on a single contact the question is
     which list to put them in, not how big it is. The catalogue still carries
     `count` and the picker still renders it — pass it through to bring the line
     back, as the bulk add-to-list flow does. */
  const addable = TENANT_LISTS
    .filter((l) => l.type === "static")
    // The picker keys on the name — that is what a membership stores. The
    // list's own id is not shown for now; pass it as `ref` to print it before
    // the name, as the picker still supports.
    .map((l) => ({ id: l.name, name: l.name, folder: l.folder }));

  /* The drawer shows the change it is about to make, split three ways: what the
     contact is in today, what will be added, and what will be taken away. A
     removal is staged rather than applied, so it stays visible — and undoable —
     until Save. */
  const kept = value.filter((n) => draft.includes(n));
  const added = draft.filter((n) => !value.includes(n));
  const removed = value.filter((n) => !draft.includes(n));

  const add = (name) => setDraft((ls) => (ls.includes(name) ? ls : [...ls, name]));
  const remove = (name) => setDraft((ls) => ls.filter((n) => n !== name));

  const sectionLabel = {
    ...TY.labelMd, letterSpacing: "0.04em", textTransform: "uppercase",
    color: DS.textMuted, fontFamily: DS.ff,
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lists"
      width={400}
      footer={(
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", width: "100%" }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" onClick={() => onSave(draft)}>Save</Btn>
        </div>
      )}
    >
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        {/* The shared picker — the same control the bulk "add to list" modal
            uses, so the two never drift apart. */}
        <EntityPicker
          entities={addable}
          selectedIds={new Set(draft)}
          onSelect={add}
          groupBy="folder"
          /* Already-added lists stay in the menu carrying a check, rather than
             vanishing — "it is already there" is an answer. */
          hideSelected={false}
          placeholder="Select and add to lists..."
          emptyLabel={({ query, allSelected }) => (query
            ? "No list matches this search"
            : allSelected ? "This contact is already in every static list" : "Start typing to search…")}
        />

        <span style={sectionLabel}>Current lists</span>
        {kept.length === 0 ? (
          <span style={{ ...TY.bodySm, color: DS.textMuted, fontFamily: DS.ff }}>
            This contact is not in any list yet.
          </span>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {kept.map((name) => (
              <RemovableChip
                key={name}
                onRemove={listType(name) === "static" ? () => remove(name) : undefined}
              >
                {name}
              </RemovableChip>
            ))}
          </div>
        )}

        {/* Each appears only once there is something in it: what you are about
            to change is a different thing from what the contact is already in,
            and keeping them apart is what makes Save legible before you press
            it. On both, the cross undoes the staged change. */}
        {added.length > 0 && (
          <>
            <span style={{ ...sectionLabel, marginTop: 4 }}>Add to</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {added.map((name) => (
                <RemovableChip key={name} onRemove={() => remove(name)}>{name}</RemovableChip>
              ))}
            </div>
          </>
        )}

        {removed.length > 0 && (
          <>
            <span style={{ ...sectionLabel, marginTop: 4 }}>Remove from</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {removed.map((name) => (
                // The cross here cancels the removal and puts the list back.
                <RemovableChip key={name} onRemove={() => add(name)}>{name}</RemovableChip>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

/* ── Consents ────────────────────────────────────────────────────────────────
   The tenant's consent catalogue (prototype data). Channel groups the picker. */
const CONSENT_ORIGIN = "Manual update";
const CONSENT_DATE = "2026-06-05"; // the prototype's TODAY, as an ISO date

/* The consent drawer — the Lists drawer's workflow, adapted to what a consent
   is: not a membership but a permission with a state.
     · the picker OPTS IN (wording says so; a consent already opted in carries
       its check, an opted-out one can be picked to opt back in)
     · each current consent is a row with its state badge and one action —
       "Opt out" or "Opt in" — rather than a chip with a cross, because removing
       a consent is not deleting it: it records an opt-out and keeps the history
     · the staged changes are listed as "Will opt in" / "Will opt out" with
       their badges before Save, each undoable
   Save writes one action per change (today, origin "Manual update")
   into the history the Consents tab shows. */
/* Save asks for the same acknowledgement as the bulk "Add contacts to a
   consent" flow: a confirmation dialog listing the changes, with a checkbox
   that must be ticked before they are recorded. */
function ConfirmConsentChanges({ changes, onCancel, onConfirm }) {
  const [ack, setAck] = useState(false);
  const adds = changes.some(([, on]) => on);
  const removes = changes.some(([, on]) => !on);
  const verb = adds && removes ? "added to or removed from" : adds ? "added to" : "removed from";
  return (
    <Modal
      open
      onClose={onCancel}
      variant="center"
      size="sm"
      title="Confirm consent changes"
      footer={(
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", width: "100%" }}>
          <Btn type="Tertiary" onClick={onCancel}>Cancel</Btn>
          <Btn type="Primary" disabled={!ack} onClick={onConfirm}>Confirm</Btn>
        </div>
      )}
    >
      <div style={{ padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
        <span style={{ ...TY.bodyMd, color: DS.textDefault, fontFamily: DS.ff }}>
          The following {changes.length === 1 ? "change" : "changes"} will be recorded for this contact:
        </span>
        <div style={{ border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusLg, padding: "4px 14px" }}>
          {changes.map(([consent, on], i) => (
            <div key={consent} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 36,
              borderTop: i === 0 ? "none" : `1px solid ${DS.borderDivider}`,
            }}>
              <span style={{ ...TY.bodyMd, color: DS.textStrong, fontFamily: DS.ff }}>{consent}</span>
              <Badge tone={on ? "success" : "danger"}>{on ? "Opt-in" : "Opt-out"}</Badge>
            </div>
          ))}
        </div>
        <Checkbox
          checked={ack}
          onChange={setAck}
          label={(
            <span style={{ ...TY.bodySm, color: DS.textSecondary, fontFamily: DS.ff }}>
              I confirm that this contact has given their consent to be {verb} this type of communication.
            </span>
          )}
        />
      </div>
    </Modal>
  );
}

function ConsentsDrawer({ open, onClose, value, onSave }) {
  const [draft, setDraft] = useState({});
  const [wasOpen, setWasOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const current = Object.fromEntries(value.map((c) => [c.label, c.on]));

  if (open !== wasOpen) {            // render-time reset on open, no effect needed
    setWasOpen(open);
    if (open) { setDraft(current); setConfirming(false); }
  }

  const set = (name, on) => setDraft((d) => ({ ...d, [name]: on }));
  const unset = (name) => setDraft((d) => {
    const next = { ...d };
    if (name in current) next[name] = current[name]; else delete next[name];
    return next;
  });
  const changes = Object.entries(draft).filter(([name, on]) => current[name] !== on);
  const optIns = changes.filter(([, on]) => on).map(([n]) => n);
  const optOuts = changes.filter(([, on]) => !on).map(([n]) => n);

  const optedIn = new Set(Object.entries(draft).filter(([, on]) => on).map(([n]) => n));
  const pickable = TENANT_CONSENTS.map((c) => ({ id: c.name, name: c.name, channel: c.channel }));

  const sectionLabel = {
    ...TY.labelMd, letterSpacing: "0.04em", textTransform: "uppercase",
    color: DS.textMuted, fontFamily: DS.ff,
  };
  const row = {
    display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "4px 0",
    borderTop: `1px solid ${DS.borderDivider}`,
  };
  const name = { flex: 1, minWidth: 0, ...TY.bodyMd, color: DS.textStrong, fontFamily: DS.ff, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Consents"
      subtitle="Opt this contact in or out"
      width={400}
      footer={(
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", width: "100%" }}>
          <Btn type="Tertiary" onClick={onClose}>Cancel</Btn>
          <Btn type="Primary" disabled={changes.length === 0} onClick={() => setConfirming(true)}>
            Save
          </Btn>
        </div>
      )}
    >
      <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
        <EntityPicker
          entities={pickable}
          selectedIds={optedIn}
          onSelect={(n) => set(n, true)}
          groupBy="channel"
          hideSelected={false}
          placeholder="Opt in to a consent..."
          emptyLabel={({ query, allSelected }) => (query
            ? "No consent matches this search"
            : allSelected ? "This contact is opted in to every consent" : "Start typing to search…")}
        />

        <span style={sectionLabel}>Current consents</span>
        {value.length === 0 ? (
          <span style={{ ...TY.bodySm, color: DS.textMuted, fontFamily: DS.ff }}>
            No consent recorded for this contact yet.
          </span>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {value.map((c, i) => {
              const staged = draft[c.label] !== c.on;
              return (
                <div key={c.label} style={{ ...row, borderTop: i === 0 ? "none" : row.borderTop, opacity: staged ? 0.5 : 1 }}>
                  <span style={name}>{c.label}</span>
                  <Badge tone={c.on ? "success" : "danger"}>{c.on ? "Opt-in" : "Opt-out"}</Badge>
                  <Btn type="Tertiary" size="Sm" disabled={staged} onClick={() => set(c.label, !c.on)}
                       style={{ width: 72 }}>
                    {c.on ? "Opt out" : "Opt in"}
                  </Btn>
                </div>
              );
            })}
          </div>
        )}

        {/* What Save will record — only shown once there is a change. The
            cross undoes it. */}
        {[["Will opt in", optIns, true], ["Will opt out", optOuts, false]].map(([label, names, on]) => (
          names.length > 0 && (
            <div key={label} style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
              <span style={sectionLabel}>{label}</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {names.map((n) => (
                  <RemovableChip key={n} onRemove={() => unset(n)}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: on ? DS.feedbackSuccess : DS.feedbackError }} />
                      {n}
                    </span>
                  </RemovableChip>
                ))}
              </div>
            </div>
          )
        ))}

        {changes.length > 0 && (
          <span style={{ ...TY.bodySm, color: DS.textSecondary, fontFamily: DS.ff }}>
            Each change is recorded today with the origin “{CONSENT_ORIGIN}”. The consent history is kept.
          </span>
        )}
      </div>
      {confirming && (
        <ConfirmConsentChanges
          changes={changes}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onSave(changes.map(([consent, on]) => ({
              consent, date: CONSENT_DATE, origin: CONSENT_ORIGIN, action: on ? "Opt-in" : "Opt-out",
            })));
          }}
        />
      )}
    </Modal>
  );
}

/* Where each consent stands right now: the most recent action wins. The rail
   shows the state, the Consents tab shows how it got there. */
function currentConsents(history = []) {
  const latest = new Map();
  history.forEach((a) => {
    const key = a.consent || "—";
    const held = latest.get(key);
    if (!held || String(a.date || "") > String(held.date || "")) latest.set(key, a);
  });
  return [...latest.entries()]
    .map(([label, a]) => ({ label, on: String(a.action).toLowerCase().startsWith("opt-in") }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/* One ticket line per row, newest purchase first. Tickets of the same booking
   stay adjacent, which is what lets the table mark them as one order without a
   parent row: a group is simply a RUN OF CONSECUTIVE ROWS sharing a reference.
   Sort by any other column and the runs break up on their own — the marks
   disappear rather than claiming a grouping that is no longer there. */
/* Another contact named in a ticket row (the beneficiary on Purchase history,
   the buyer on Received tickets), as a link to their record. */
function ContactLink({ person }) {
  return (
    <Link
      to={`/contacts/${person.id}`}
      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
      style={{ ...TY.bodyMd, fontWeight: 500, fontFamily: DS.ff, color: DS.brandPrimary, textDecoration: "none" }}
    >
      {person.name}
    </Link>
  );
}

/* Event name, with a wallet icon when the ticket's pass is in the phone wallet
   (Destinations spec §4). Mock status from utils/walletPasses.js, keyed on the buyer. */
function WalletEvent({ line }) {
  const w = walletFor(line.buyer?.id, line);
  const name = line.event || "—";
  if (!w || w.walletPassStatus === "Not installed") return name;
  const on = w.walletPassStatus === "Installed";
  const when = w.walletInstalledAt ? new Date(`${w.walletInstalledAt}T00:00:00`).toLocaleDateString("en-GB") : "";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
      <Tooltip label={on ? `Wallet pass · ${w.walletProvider} · installed ${when}` : `Wallet pass removed · ${w.walletProvider}`}>
        <span style={{ display: "inline-flex" }}><Ico.Wallet s={16} c={on ? DS.feedbackSuccess : DS.textMuted} /></span>
      </Tooltip>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
    </span>
  );
}

function buildTicketRows(tickets = []) {
  return [...(tickets || [])]
    .sort((a, b) => String(b.purchaseDate || "").localeCompare(String(a.purchaseDate || ""))
      || String(a.purchaseId || "").localeCompare(String(b.purchaseId || "")))
    .map((t, i) => ({
      id: `t${i}`,
      // The grouping key is the internal purchase id; the purchase NUMBER is what
      // the table prints. Two lines of one checkout share both.
      purchaseId: t.purchaseId || `date-${t.purchaseDate}`,
      _raw: {
        purchaseDate: +new Date(t.purchaseDate || 0),
        purchaseNumber: t.purchaseNumber || "",
        purchaseId: t.purchaseId || "",
        productType: t.productType || "",
        eventType: t.type || "",
        event: t.event || "",
        performance: +new Date(t.performance || t.eventDate || 0),
        venue: t.venue || "",
        category: t.category || "",
        priceFormula: t.priceFormula || "",
        salesChannel: t.salesChannel || "",
        ticketCount: t.quantity ?? 0,
        unitPrice: t.price ?? 0,
        totalAmount: t.total ?? 0,
        status: t.status || "",
        beneficiary: t.beneficiary?.name ?? "",
        boughtBy: t.buyer?.name ?? "",
        product: t.product || "",
        brand: t.brand || "",
        orderStatus: t.orderStatus || "",
        paymentStatus: t.paymentStatus || "",
        paymentType: t.paymentType || "",
        coupon: t.coupon || "",
        isGift: t.isGift == null ? "" : t.isGift ? "Yes" : "No",
      },
      cells: {
        purchaseDate: formatDate(t.purchaseDate),
        purchaseNumber: t.purchaseNumber || "—",
        purchaseId: t.purchaseId || "—",
        productType: t.productType || "—",
        eventType: t.type || "—",
        event: <WalletEvent line={t} />,
        performance: t.performance ? formatDateTime(t.performance) : formatDate(t.eventDate),
        venue: t.venue || "—",
        category: t.category || "—",
        priceFormula: t.priceFormula || "—",
        salesChannel: t.salesChannel || "—",
        ticketCount: t.quantity ?? "—",
        unitPrice: formatCurrency(t.price),
        totalAmount: formatCurrency(t.total),
        status: { label: formatStatus(t.status), tone: statusTone(t.status) },
        // No beneficiary = bought for themself, so the cell stays empty.
        beneficiary: t.beneficiary ? <ContactLink person={t.beneficiary} /> : "—",
        boughtBy: t.buyer ? <ContactLink person={t.buyer} /> : "—",
        // E-commerce lines only — ticket lines leave them empty.
        product: t.product || "—",
        brand: t.brand || "—",
        orderStatus: t.orderStatus || "—",
        paymentStatus: t.paymentStatus || "—",
        paymentType: t.paymentType || "—",
        coupon: t.coupon || "—",
        isGift: t.isGift == null ? "—" : t.isGift ? "Yes" : "No",
      },
    }));
}

/* ── Campaign metrics ───────────────────────────────────────────────────────
   Computed from the campaign rows themselves rather than the pre-baked
   `stats.engagement`, so the card and the Campaigns tab below it never disagree.
   All three rates share `sent` as the denominator, which keeps the bars nested
   (received ≥ opened ≥ clicked) and directly comparable. */
function campaignMetrics(contact) {
  const rows = contact.campaigns || [];
  const sent = rows.filter((c) => c.sentAt).length || rows.length;
  const received = rows.filter((c) => c.receivedAt).length;
  const opened = rows.filter((c) => c.openedAt).length;
  const clicked = rows.filter((c) => c.clickedAt).length;
  return { sent, received, opened, clicked };
}

/* ── Right-rail collapsible section ───────────────────────────────────────────
   Aligned on the DS rail (Design page, node 2052:42366) read with
   get_design_context 2026-09:
     section  px 20 · py 14 · gap 8 · divider 1px border/divider
     header   title Inter SemiBold 14/16 in BRAND/PRIMARY (not text/strong) +
              16px chevron, down when open, rotated -90° when closed
     rows     the DS has two variants — stacked (label over value) and inline
              (label left, value right, used on Segmentation / Membership /
              Metadata) — plus three specials: a "→ role — structure" line in
              brand/primary Medium, an email link in brand/primary with a
              leading icon, and a monospaced id.

   ⚠ DELIBERATE DEVIATION: the inline variant is NOT used here. Every field on
     this record is rendered label-over-value, on the PM's instruction — one
     field format everywhere beats matching the DS's two, because a rail that
     switches alignment halfway down reads as two different lists. The specials
     keep their own treatment; only the alignment is unified.

   ⚠ The rail's row text is Inter Regular 12/15, which is NOT a published style:
     the scale's 12px step (Label/Medium) is Medium 500 at 15/16. Kept local
     rather than added to TY — raise it with the designer if it spreads.
   ⚠ Its LINE HEIGHTS are not uniform either. Same 12px size, three leadings:
     15px on the label/value rows, 14px on the contact lines (email, phone) and
     on the id label, 13px on the monospaced id itself. Reproduced exactly here
     (RAIL_TEXT / RAIL_TIGHT / RAIL_MONO), but it reads as drift rather than
     intent — one leading for one size would be the fix.
   ⚠ The DS node also omits the divider between Personal identity and Contact
     details while every other section has one. Read as a slip, so every section
     here carries the rule.
   ⚠ Tags stay on the shared DS `Badge`. The design's pills are 10px (below the
     11px DS floor) in #16704A / #EEE5FF, neither of which exists in the token
     set — matching them exactly would introduce three off-system values. */
const RAIL_TEXT  = { fontSize: 12, fontWeight: 400, lineHeight: "15px" }; // label/value rows
const RAIL_TIGHT = { fontSize: 12, fontWeight: 400, lineHeight: "14px" }; // contact lines, id label
const RAIL_MONO  = { fontSize: 12, fontWeight: 500, lineHeight: "13px" }; // the id itself

function RailRow({ label, value, values, type }) {
  const labelStyle = { ...RAIL_TEXT, fontFamily: DS.ff, color: DS.textMuted };
  const valueStyle = { ...RAIL_TEXT, fontFamily: DS.ff, color: DS.textStrong };
  const clip = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

  if (type === "role") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={labelStyle}>{label}</span>
        {values.map((v, i) => (
          <span key={i} style={{ ...RAIL_TEXT, fontWeight: 500, fontFamily: DS.ff, color: DS.brandPrimary }}>→ {v}</span>
        ))}
      </div>
    );
  }

  if (type === "link") {
    const line = (
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <Ico.Mail s={12} c={DS.textMuted} />
        <span style={{ ...RAIL_TIGHT, fontFamily: DS.ff, color: DS.brandPrimary, ...clip }}>{value}</span>
      </div>
    );
    if (!label) return line;
    return (
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span style={labelStyle}>{label}</span>
        {line}
      </div>
    );
  }

  // Organisation — label over value, with the company glyph leading the name
  // the way the mail glyph leads the email. Styled as a link to the structure
  // record; the structure page doesn't exist yet, so it goes nowhere for now.
  if (type === "organisation") {
    return (
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span style={labelStyle}>{label}</span>
        <a
          href="#"
          onClick={(e) => e.preventDefault()}
          title={`Open ${value}`}
          onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
          style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0,
                   textDecoration: "none", color: DS.brandPrimary, cursor: "pointer" }}
        >
          <Ico.Organization s={12} c={DS.brandPrimary} />
          <span style={{ ...RAIL_TEXT, fontWeight: 500, fontFamily: DS.ff, color: DS.brandPrimary, ...clip }}>{value}</span>
        </a>
      </div>
    );
  }

  // Label over value — the one field format on this record.
  return (
    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
      <span style={labelStyle}>{label}</span>
      <span style={{
        ...(type === "mono" ? { ...RAIL_MONO, fontFamily: DS.ffm, color: DS.textMuted } : valueStyle),
        ...clip,
      }}>
        {value}
      </span>
    </div>
  );
}

/* A list of named states — not a field, so it is the one thing in the rail that
   is not label-over-value: the name reads on the left and its state as a pill on
   the right, which is how a permission list is read. */
function RailStates({ items }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((it) => (
        <div key={it.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span style={{ ...RAIL_TEXT, fontFamily: DS.ff, color: DS.textStrong,
                         overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {it.label}
          </span>
          <Badge tone={it.on ? "success" : "danger"}>{it.on ? "Opt-in" : "Opt-out"}</Badge>
        </div>
      ))}
    </div>
  );
}

function RailSection({ title, rows, tags, chips, states, action, open, onToggle, last }) {
  const shown = (rows || []).filter((r) =>
    r.type === "role" ? r.values?.length > 0 : r.value != null && r.value !== "");

  return (
    <div style={{ borderBottom: last ? "none" : `1px solid ${DS.borderDivider}` }}>
      {/* DS section box: one container at px20/py14 with an 8px gap, so the
          header-to-first-row rhythm matches the row-to-row rhythm. */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "14px 20px" }}>
        <button
          type="button"
          onClick={onToggle}
          style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 8, padding: 0, background: "transparent", border: "none", cursor: "pointer",
            fontFamily: DS.ff, ...TY.bodyMdBold, lineHeight: "16px", color: DS.brandPrimary,
            textAlign: "left",
          }}
        >
          {title}
          <span style={{
            display: "flex", flexShrink: 0,
            transform: open ? "none" : "rotate(-90deg)",
            transition: `transform ${DS.durFast} ${DS.ease}`,
          }}>
            <Ico.ArrowDown s={14} c={DS.textStrong} />
          </span>
        </button>

        {open && (
          <>
            {tags?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {tags.map((t, i) => <Badge key={i}>{t}</Badge>)}
              </div>
            )}
            {/* List memberships are DS chips on an 8px wrapping grid, not badges:
                a membership is something you can take off the contact, and the
                chip is the atom that carries that. */}
            {chips?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {chips.map((c) => (
                  <RemovableChip key={c.label} onRemove={c.onRemove}>{c.label}</RemovableChip>
                ))}
              </div>
            )}
            {states?.length > 0 && <RailStates items={states} />}
            {shown.map((r, i) => <RailRow key={i} {...r} />)}
            {shown.length === 0 && !tags?.length && !chips?.length && !states?.length && (
              <span style={{ ...RAIL_TEXT, fontFamily: DS.ff, color: DS.textMuted }}>No data</span>
            )}
            {/* The section's own edit affordance, at its foot — the content above
                it stays read-only until the user asks to change it. */}
            {action && <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 2 }}>{action}</div>}
          </>
        )}
      </div>
    </div>
  );
}

/* Read mode of the contact's notes. They are written in the create / edit
   drawer, like every other field of the record, so here they are only shown —
   line breaks kept — with a shortcut back into the drawer. */
function NotesBlock({ notes, onEdit }) {
  const text = (notes ?? "").trim();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ ...TY.labelMd, color: DS.textSecondary, fontFamily: DS.ff }}>Notes</span>
      <div style={{
        minHeight: 232, boxSizing: "border-box", padding: 16,
        background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`,
        borderRadius: DS.radiusLg, display: "flex", flexDirection: "column", gap: 12,
      }}>
        {text ? (
          <p style={{
            margin: 0, flex: 1, whiteSpace: "pre-wrap", overflowWrap: "anywhere",
            ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault,
          }}>
            {text}
          </p>
        ) : (
          <span style={{ flex: 1, ...TY.bodyMd, fontFamily: DS.ff, color: DS.textMuted }}>
            No notes about this contact yet.
          </span>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <IconBtn
            kind="Filled"
            size="Sm"
            icon={<Ico.EditSquare s={14} />}
            title={text ? "Edit notes" : "Add a note"}
            aria-label={text ? "Edit notes" : "Add a note"}
            onClick={onEdit}
          />
        </div>
      </div>
    </div>
  );
}

/* Keyed on the contact so following a link to another contact (a buyer or a
   beneficiary) starts that record fresh instead of carrying this one's state. */
export default function ContactRecord({ selectedContact }) {
  const { id } = useParams();
  const contactId = id || selectedContact?.id;
  return <ContactRecordView key={contactId} contactId={contactId} />;
}

function ContactRecordView({ contactId }) {

  // Tab switching is inert until Molecules/Tab exists — see the placeholder below.
  const [activeTab, setActiveTab] = useState("tickets");
  const [sort, setSort] = useState({ key: null, dir: "asc" });
  /* Column visibility + order, kept PER TAB so each transaction table remembers
     its own setup. Keyed by tab; a tab with no entry yet shows every column. */
  const [columnConfig, setColumnConfig] = useState({});
  const [page, setPage] = useState(0);
  const [openSections, setOpenSections] = useState({
    personal: true, coordinates: true, lists: true,
    consents: true, preferences: false, others: false,
  });
  const toggle = (k) => setOpenSections((s) => ({ ...s, [k]: !s[k] }));

  const contact = useMemo(
    () => (contactId && Array.isArray(contactsData) ? contactsData.find((c) => c.id === contactId) : null),
    [contactId],
  );

  /* Memberships are edited in the drawer, so they live in state rather than
     being read straight off the record each render. */
  const [lists, setLists] = useState(() => contact?.lists ?? []);
  const [listsDrawerOpen, setListsDrawerOpen] = useState(false);
  /* Consent actions are appended from the drawer, so the history is state too. */
  const [consentHistory, setConsentHistory] = useState(() => contact?.consentHistory ?? []);
  const [consentsDrawerOpen, setConsentsDrawerOpen] = useState(false);
  /* The fields the Edit drawer owns. Held in state so an edit shows up
     everywhere the record reads them — header, rail and all. */
  const [details, setDetails] = useState(() => ({
    email: contact?.identity?.email ?? "",
    firstName: contact?.identity?.firstName ?? "",
    lastName: contact?.identity?.lastName ?? "",
    dateOfBirth: contact?.identity?.dateOfBirth ?? "",
    age: contact?.identity?.age ?? "",
    civility: contact?.identity?.civility ?? "",
    gender: contact?.identity?.gender ?? "",
    phones: [contact?.coordinates?.phone].filter(Boolean),
    addressLines: [contact?.coordinates?.address].filter(Boolean),
    postalCode: contact?.coordinates?.postalCode ?? "",
    city: contact?.coordinates?.city ?? "",
    country: contact?.coordinates?.country ?? "",
    organisation: contact?.structure ?? "",
    role: (contact?.accessControls || [])[0]?.role ?? "",
    notes: contact?.notes ?? "",
  }));
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);

  const TABS = useMemo(() => {
    if (!contact) return {};
    return {
      /* One row per TICKET. The basket-level parent row this replaced made the
         column manager ambiguous — half the columns belonged to the order and
         half to the item — so the table is flat again and the booking is shown
         by grouping instead. */
      tickets: {
        label: "Purchase history",
        groupBy: "purchaseId",
        /* Every field the purchase record carries is available here; the ones a
           user reaches for less often ship hidden, so the default table stays
           readable and the column configuration does the rest. */
        columns: [
          { key: "purchaseDate", label: "Purchase date", locked: true }, // identity column — always shown, first
          { key: "purchaseNumber", label: "Purchase number" },
          { key: "purchaseId", label: "Purchase ID", defaultHidden: true },
          { key: "productType", label: "Product type", defaultHidden: true },
          { key: "eventType", label: "Event type", defaultHidden: true },
          { key: "event", label: "Event" },
          { key: "product", label: "Product" },
          { key: "brand", label: "Brand", defaultHidden: true },
          { key: "performance", label: "Performance", defaultHidden: true },
          { key: "venue", label: "Venue", defaultHidden: true },
          { key: "category", label: "Category" },
          { key: "priceFormula", label: "Price formula", defaultHidden: true },
          { key: "salesChannel", label: "Sales channel", defaultHidden: true },
          { key: "orderStatus", label: "Order status", defaultHidden: true },
          { key: "paymentStatus", label: "Payment status", defaultHidden: true },
          { key: "paymentType", label: "Payment type", defaultHidden: true },
          { key: "coupon", label: "Coupon", defaultHidden: true },
          { key: "isGift", label: "Gift", defaultHidden: true },
          { key: "ticketCount", label: "Quantity", type: "number" },
          { key: "unitPrice", label: "Unit price", type: "number" },
          { key: "totalAmount", label: "Total amount", type: "number" },
          { key: "status", label: "Status", type: "status" },
          { key: "beneficiary", label: "Beneficiary", defaultHidden: true },
        ],
        rows: buildTicketRows(purchasedTickets(contact.id)),
      },
      /* Tickets someone else bought for this contact. Kept out of Purchase
         history so that tab — and the spend KPIs — stay about what the contact
         paid for. Amounts here are the buyer's. */
      received: {
        label: "Received tickets",
        groupBy: "purchaseId",
        columns: [
          { key: "purchaseDate", label: "Purchase date", locked: true }, // identity column — always shown, first
          { key: "boughtBy", label: "Bought by" },
          { key: "purchaseNumber", label: "Purchase number", defaultHidden: true },
          { key: "purchaseId", label: "Purchase ID", defaultHidden: true },
          { key: "productType", label: "Product type", defaultHidden: true },
          { key: "eventType", label: "Event type", defaultHidden: true },
          { key: "event", label: "Event" },
          { key: "product", label: "Product" },
          { key: "brand", label: "Brand", defaultHidden: true },
          { key: "performance", label: "Performance", defaultHidden: true },
          { key: "venue", label: "Venue", defaultHidden: true },
          { key: "category", label: "Category" },
          { key: "priceFormula", label: "Price formula", defaultHidden: true },
          { key: "salesChannel", label: "Sales channel", defaultHidden: true },
          { key: "orderStatus", label: "Order status", defaultHidden: true },
          { key: "paymentStatus", label: "Payment status", defaultHidden: true },
          { key: "paymentType", label: "Payment type", defaultHidden: true },
          { key: "coupon", label: "Coupon", defaultHidden: true },
          { key: "isGift", label: "Gift", defaultHidden: true },
          { key: "ticketCount", label: "Quantity", type: "number" },
          { key: "unitPrice", label: "Unit price", type: "number" },
          { key: "totalAmount", label: "Total amount", type: "number" },
          { key: "status", label: "Status", type: "status" },
        ],
        rows: buildTicketRows(receivedTickets(contact.id)),
      },
      campaigns: {
        label: "Campaigns",
        columns: [
          { key: "name", label: "Campaign name" },
          { key: "type", label: "Type" },
          { key: "sendDate", label: "Send date" },
          { key: "received", label: "Received" },
          { key: "opened", label: "Opened" },
          { key: "clicked", label: "Clicked" },
        ],
        /* The data carries sentAt / receivedAt / openedAt / clickedAt; this
           mapping used to read sendDate / received / opened, which do not exist,
           so every row rendered "—" and "No". */
        /* Received / Opened / Clicked carry the moment it happened rather than a
           yes-no: the timestamp answers both questions at once, and an em dash
           reads as "never" without needing a word for it. Sorting is on the
           timestamp, so a column orders by when, with the blanks together. */
        rows: (contact.campaigns || []).map((c, i) => ({
          id: `c${i}`,
          _raw: { name: c.name || "", type: c.type || "", sendDate: +new Date(c.sentAt || 0),
                  received: +new Date(c.receivedAt || 0), opened: +new Date(c.openedAt || 0),
                  clicked: +new Date(c.clickedAt || 0) },
          name: c.name || "—",
          type: c.type || "—",
          sendDate: formatDateTime(c.sentAt),
          received: formatDateTime(c.receivedAt),
          opened: formatDateTime(c.openedAt),
          clicked: formatDateTime(c.clickedAt),
        })),
      },
      /* The consent ACTION HISTORY, not the current state: one row per opt-in or
         opt-out, newest first. What a consent is set to today is the top row for
         that consent; how it got there is everything under it, which is the part
         that matters when someone asks why a contact is being mailed. */
      consents: {
        label: "Consents",
        groupBy: "consent",
        columns: [
          { key: "consent", label: "Consent" },
          { key: "date", label: "Date" },
          { key: "origin", label: "Origin" },
          { key: "action", label: "Action", type: "status" },
        ],
        rows: buildConsentRows(consentHistory),
      },
      access: { label: "Access controls", columns: [{ key: "label", label: "Access" }], rows: [] },
      contributions: {
        label: "Contributions",
        columns: [
          { key: "label", label: "Contribution" },
          { key: "amount", label: "Amount", type: "number" },
        ],
        rows: (contact.contributions || []).map((c, i) => ({
          id: `n${i}`, label: c.label || c.type || "—", amount: formatCurrency(c.amount),
          _raw: { label: c.label || c.type || "", amount: c.amount ?? 0 },
        })),
      },
    };
  }, [contact, consentHistory]);

  if (!contact) {
    return (
      <div style={{
        fontFamily: DS.ff, minHeight: 400, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 12,
      }}>
        <span style={{ ...TY.headlineMd, color: DS.textStrong }}>Contact not found</span>
        <span style={{ ...TY.bodyMd, color: DS.textMuted }}>No contact matches this id.</span>
      </div>
    );
  }

  const purchases = purchaseMetrics(contact);
  const consumption = consumptionMetrics(contact);
  const rfm = RFM_DIMS.map((d) => ({
    label: d.label,
    value: d.value(consumption[d.key], purchases.currency),
    caption: d.caption(consumption[d.key]),
    Icon: d.Icon,
  }));
  const campaigns = campaignMetrics(contact);
  const name = `${details.firstName || ""} ${details.lastName || ""}`.trim() || "Unnamed contact";
  const tab = TABS[activeTab] ?? TABS.tickets;
  const tabKeys = Object.keys(TABS);

  const allColumns = tab.columns ?? [];
  const defaultConfig = allColumns.map((c) => ({ key: c.key, visible: !c.defaultHidden }));
  const config = columnConfig[activeTab] ?? defaultConfig;
  const visibleColumns = config
    .filter((c) => c.visible)
    .map((c) => allColumns.find((col) => col.key === c.key))
    .filter(Boolean);
  const setConfig = (next) => setColumnConfig((s) => ({ ...s, [activeTab]: next }));
  const selectTab = (key) => { setActiveTab(key); setSort({ key: null, dir: "asc" }); setPage(0); };

  // Sort on `_raw` — the displayed values are formatted strings, so sorting
  // those would order dates and currency lexicographically.
  const sortedRows = (() => {
    if (!sort.key) return tab.rows;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...tab.rows].sort((a, b) => {
      const av = a._raw?.[sort.key] ?? a[sort.key];
      const bv = b._raw?.[sort.key] ?? b[sort.key];
      if (av === bv) return 0;
      return (typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv))) * dir;
    });
  })();

  const pages = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE));
  /* A group is a run of consecutive rows sharing the tab's `groupBy` value —
     one booking on Purchase history, one consent on Consents — decided on the
     rows AS DISPLAYED. Re-sorting by any column simply dissolves the groups
     rather than marking a grouping that no longer holds. The run is computed
     over the full sorted list, not the page, so a group split across a page
     break still reads correctly on the second page. */
  const groupBy = tab.groupBy;
  const pageRows = sortedRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((r, i) => {
    const absolute = page * PAGE_SIZE + i;
    const previous = sortedRows[absolute - 1];
    return {
      ...r,
      _firstOfGroup: !groupBy || !previous || previous[groupBy] !== r[groupBy],
    };
  });
  const handleSort = (key) => {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
    setPage(0);
  };

  return (
    /* One page rhythm: 32px gutter (the app-shell standard), 24px top, and a
       single 24px column gap between the header and the body. Previously the
       header wrapper had 0 bottom padding and the body 0 top, so the KPI cards
       butted straight against the header card. */
    <div style={{ fontFamily: DS.ff, display: "flex", flexDirection: "column", gap: 24 }}>

      {/* ── Page header — shared DS Organisms/PageHeader, Type=Contact (2053:449).
             Replaces the bespoke flush "Identity band" this page first used: the
             two Figma designs disagreed and the DS component is the resolution. */}
      <div>
        <PageHeader
          type="contact"
          title={name}
          avatarName={name}
          status="Active client"
          details={[
            details.email,
            // The header shows the first number; the rail lists them all.
            details.phones?.[0],
            [...(details.addressLines ?? []), details.country].filter(Boolean).join(", "),
            details.dateOfBirth
              ? `Born ${formatDate(details.dateOfBirth)}${details.age ? ` (${details.age})` : ""}`
              : null,
          ]}
          actions={(
            <>
              {/* Secondary before Primary, per the Principles page. Both record
                  actions here are destructive, so they live behind the menu
                  rather than as buttons someone can hit by accident. */}
              <ActionMenu
                label="Options"
                size="Md"
                items={[
                  { label: "Merge with another contact", icon: <Ico.Merge s={16} c={DS.textSecondary} />, onClick: () => setMergeOpen(true) },
                  { label: "Anonymize", icon: <Ico.User s={16} c={DS.textSecondary} /> },
                  { label: "Delete", icon: <Ico.Trash s={16} c={DS.actionDanger} />, danger: true },
                ]}
              />
              <Btn type="Primary" onClick={() => setEditDrawerOpen(true)}>Edit contact</Btn>
            </>
          )}
        />
      </div>

      {/* ── Body: main column + 280 rail ───────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>

        <div style={{ flex: "1 0 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Metrics — a Carousel of KPI pages, as the design shows: two cards
              with the DS CarouselDots (1973:6506) beneath. Page 1 uses the two
              KPI Card types that fit this record's data (Molecules/KPI Card
              2006:6803) — spend is a breakdown, so Donut; campaign engagement is
              a set of rates against a total, so Progress. Page 2 carries the
              headline numbers those two don't state outright, as Stat cards. */}
          <Carousel
            label="metrics page"
            pages={[
            <div key="p1" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex" }}>
                <KpiCard
                  type="rfm"
                  label="Purchase behaviour"
                  rows={rfm}
                  empty={consumption.recency == null ? {
                    Icon: Ico.Cart,
                    title: "No purchase yet",
                    text: "Recency, frequency and monetary value will show after this contact's first order.",
                  } : undefined}
                />
              </div>
              <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex" }}>
                {/* Back to the DS Progress type: the open rate as the headline,
                    open and click rates as tracks, and the send count as a
                    muted track — it is a count, not a rate. */}
                <KpiCard
                  type="progress"
                  label="Engagement"
                  meta={`${campaigns.opened} / ${campaigns.sent} opened`}
                  value={`${pctOf(campaigns.opened, campaigns.sent)}%`}
                  rows={[
                    { label: "Open rate", value: `${pctOf(campaigns.opened, campaigns.sent)}%`, pct: pctOf(campaigns.opened, campaigns.sent) },
                    { label: "Click rate", value: `${pctOf(campaigns.clicked, campaigns.sent)}%`, pct: pctOf(campaigns.clicked, campaigns.sent) },
                    { label: "Campaigns sent", value: campaigns.sent, pct: campaigns.sent > 0 ? 100 : 0, tone: "muted" },
                  ]}
                />
              </div>
            </div>,
            <div key="p2" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              {/* The spend breakdown moved here when page 1 took on the
                  behaviour stats — it answers a different question (where the
                  money went) and was worth keeping. */}
              <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex" }}>
                <KpiCard
                  type="donut"
                  label="Spending by category"
                  total={formatCurrency(purchases.total, purchases.currency)}
                  totalLabel="total"
                  segments={purchases.segments.map((sgm) => ({
                    ...sgm,
                    display: formatCurrency(sgm.value, purchases.currency),
                  }))}
                  note={`${purchases.countInWindow} purchase${purchases.countInWindow === 1 ? "" : "s"} in ${LOYALTY_MONTHS} mo · last ${sinceLabel(purchases.lastDate)}`}
                />
              </div>
              <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex" }}>
                <KpiCard
                  label="Customer since"
                  value={sinceLabel(contact.source?.createdAt)}
                  sub={[formatDate(contact.source?.createdAt), contact.source?.acquisitionSource].filter(Boolean).join(" · ")}
                />
              </div>
            </div>,
          ]}
          />

          {/* Tabs — shared DS Molecules/Tab (465:93). This was a <Placeholder/>
              while the component was missing from the codebase; it exists now. */}
          <Tabs
            value={activeTab}
            onChange={selectTab}
            divider
            tabs={tabKeys.map((key) => ({
              value: key,
              label: TABS[key].label,
              // The DS tab is a fixed 120; these labels are longer, so each tab
              // takes the width its own label needs.
              width: Math.max(120, TABS[key].label.length * 8 + 32),
            }))}
          />

          {/* Orders table — shared DS Table. The design uses a bespoke
              "Row / Table Commandes" symbol (1796:4649); the generic Cell matrix
              covers the same row shape, so this uses Table. */}
          <Table
            columns={visibleColumns}
            rows={pageRows}
            rowId={(r) => r.id}
            cell={(r, key) => (r.cells ? r.cells[key] : r[key])}
            /* Every cell reads the same on every row; the grouping is carried by
               the rule alone — it opens each new group, and rows inside a group
               have none, so one booking (or one consent's history) reads as a
               single block. */
            rowStyle={groupBy ? (r) => (r._firstOfGroup
              ? { borderTop: `1px solid ${DS.borderTableSep}` }
              : null) : undefined}
            toolbar={{
              columnConfig: (
                <ColumnCustomizer
                  label="Configure columns"
                  config={config}
                  allColumns={allColumns}
                  defaultConfig={defaultConfig}
                  onChange={setConfig}
                />
              ),
            }}
            sortKey={sort.key}
            sortDir={sort.dir}
            onSort={handleSort}
            page={page}
            pages={pages}
            setPage={setPage}
            total={sortedRows.length}
            pageSize={PAGE_SIZE}
            emptyState={(
              <div style={{ padding: 40, textAlign: "center", ...TY.bodySm, color: DS.textMuted, fontFamily: DS.ff }}>
                Nothing to show for {tab.label.toLowerCase()}
              </div>
            )}
          />

          {/* Notes + events map */}
          <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
            <div style={{ flex: "1 0 0", minWidth: 0 }}>
              <NotesBlock notes={details.notes} onEdit={() => setEditDrawerOpen(true)} />
            </div>
            <div style={{ flex: "1 0 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ ...TY.labelMd, color: DS.textSecondary }}>Events</span>
              <Placeholder name="Maps / Full Map" height={232} note="used by this screen but absent from every DS component page" />
            </div>
          </div>
        </div>

        {/* ── Right rail (2052:42366) — 280 wide ───────────────────────────── */}
        <div style={{
          width: 280, flexShrink: 0, background: DS.surfaceCanvas,
          border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusXl,
          boxShadow: DS.shadowSm, overflow: "hidden",
        }}>
          <RailSection
            title="Personal information"
            open={openSections.personal}
            onToggle={() => toggle("personal")}
            rows={[
              { label: "Email", type: "link", value: details.email },
              { label: "First name", value: details.firstName },
              { label: "Last name", value: details.lastName },
              // The DS pairs birth date and age on one line: "05/05/1962 (63 ans)".
              { label: "Date of birth", value: details.dateOfBirth
                ? `${formatDate(details.dateOfBirth)}${details.age ? ` (${details.age})` : ""}` : null },
              { label: "Civility", value: details.civility },
              { label: "Gender", value: details.gender },
            ]}
          />
          <RailSection
            title="Coordinates"
            open={openSections.coordinates}
            onToggle={() => toggle("coordinates")}
            rows={[
              ...(details.phones?.length
                ? details.phones.map((p, i) => ({
                  label: i === 0 ? "Phone" : `Phone ${i + 1}`,
                  value: p,
                }))
                : [{ label: "Phone", value: null }]),
              ...(details.addressLines?.length
                ? details.addressLines.map((line, i) => ({
                  label: i === 0 ? "Address" : `Address ${i + 1}`,
                  value: line,
                }))
                : [{ label: "Address", value: null }]),
              { label: "Postal code", value: details.postalCode },
              { label: "City", value: details.city },
              { label: "Country", value: details.country },
            ]}
          />
          <RailSection
            title="Lists"
            open={openSections.lists}
            onToggle={() => toggle("lists")}
            /* Read-only: a chip carries no remove cross here. Taking a contact
               off a list happens through the edit action below, not by a stray
               click on a chip. */
            chips={lists.map((name) => ({ label: name }))}
            action={(
              <IconBtn
                kind="Filled"
                size="Sm"
                icon={<Ico.EditSquare s={14} />}
                title="Edit lists"
                aria-label="Edit lists"
                onClick={() => setListsDrawerOpen(true)}
              />
            )}
          />
          <RailSection
            title="Consents"
            open={openSections.consents}
            onToggle={() => toggle("consents")}
            states={currentConsents(consentHistory)}
            action={(
              <IconBtn
                kind="Filled"
                size="Sm"
                icon={<Ico.EditSquare s={14} />}
                title="Edit consents"
                aria-label="Edit consents"
                onClick={() => setConsentsDrawerOpen(true)}
              />
            )}
          />
          <RailSection
            title="Preferences"
            open={openSections.preferences}
            onToggle={() => toggle("preferences")}
            rows={(contact.preferences || []).map((p) => ({ label: p.label, value: p.value }))}
          />
          {/* Everything the four named sections do not claim: the professional
              side of the record plus its provenance. */}
          <RailSection
            title="Others"
            open={openSections.others}
            onToggle={() => toggle("others")}
            last
            rows={[
              { label: "Organisation", type: "organisation", value: details.organisation },
              { label: "Role", value: details.role },
              {
                label: "Roles & structures",
                type: "role",
                values: (contact.accessControls || []).map((a) => `${a.role} — ${a.structure}`),
              },
              { label: "Created", value: formatDate(contact.source?.createdAt) },
              { label: "Acquisition source", value: contact.source?.acquisitionSource },
              { label: "Contact ID", type: "mono", value: contact.id },
            ]}
          />
        </div>
      </div>

      <ContactFormDrawer
        mode="edit"
        open={editDrawerOpen}
        onClose={() => setEditDrawerOpen(false)}
        value={details}
        onSave={(next) => { setDetails(next); setEditDrawerOpen(false); }}
      />
      <MergeContactsModal
        open={mergeOpen}
        onClose={() => setMergeOpen(false)}
        primaryId={contact.id}
        primary={details}
        onConfirm={(merged) => setDetails(merged)}
      />
      <ListsDrawer
        open={listsDrawerOpen}
        onClose={() => setListsDrawerOpen(false)}
        value={lists}
        onSave={(next) => { setLists(next); setListsDrawerOpen(false); }}
      />
      <ConsentsDrawer
        open={consentsDrawerOpen}
        onClose={() => setConsentsDrawerOpen(false)}
        value={currentConsents(consentHistory)}
        onSave={(actions) => { setConsentHistory((h) => [...actions, ...h]); setConsentsDrawerOpen(false); }}
      />
    </div>
  );
}
