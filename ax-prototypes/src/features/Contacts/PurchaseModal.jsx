/**
 * Purchase modal: opened from the CTA at the end of a Purchase history row
 * (one row per purchase). Rows and columns of that table: purchaseRows.jsx.
 *
 * Built to hold a big purchase (10+ lines) without turning into a long scroll:
 *   · Purchase   every purchase-level field, always shown ("—" when not filled
 *                in), so every purchase reads with the same structure.
 *   · Lines      one TABLE per line type, behind Tabs with counts (Tickets /
 *                Products), so 10 lines are 10 compact rows rather than
 *                10 cards. Each table carries every field its type can have;
 *                empty ones show "—". Sortable, searchable, scrolls sideways.
 */
import { useState } from "react";
import { Link } from "react-router";
import { DS, TY } from "../../utils/designSystem";
import { Btn } from "../../components/Btn";
import Modal from "../../components/Modal";
import Table from "../../components/Table";
import Tabs from "../../components/Tabs";
import { formatDate, formatDateTime, money, statusTone } from "./purchaseRows";

const dash = (v) => (v == null || v === "" ? "—" : v);
const yesNo = (v) => (v == null ? "—" : v ? "Yes" : "No");

function PersonLink({ person }) {
  return (
    <Link to={`/contacts/${person.id}`} style={{ ...TY.bodyMd, fontFamily: DS.ff, fontWeight: 500, color: DS.brandPrimary, textDecoration: "none" }}>
      {person.name}
    </Link>
  );
}

function StatusText({ status }) {
  if (!status) return "—";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 8, height: 8, borderRadius: DS.radiusPill, background: statusTone(status) }} />
      {status}
    </span>
  );
}

/* Each column: label, how to display, how to sort. Every column is always
   there — a line that doesn't fill a field shows "—". */
const col = (key, label, show, sort, extra = {}) => ({ key, label, show, sort: sort ?? show, ...extra });

const TICKET_COLUMNS = [
  col("event", "Event", (l) => dash(l.event), null, { width: 220 }),
  col("eventType", "Event type", (l) => dash(l.type)),
  col("performance", "Performance", (l) => dash(formatDateTime(l.performance) ?? formatDate(l.eventDate)), (l) => +new Date(l.performance || l.eventDate || 0), { width: 168 }),
  col("venue", "Venue", (l) => dash(l.venue)),
  col("category", "Category", (l) => dash(l.category)),
  col("priceFormula", "Price formula", (l) => dash(l.priceFormula)),
  col("quantity", "Quantity", (l) => dash(l.quantity), (l) => l.quantity ?? 0, { type: "number", width: 136 }),
  col("unitPrice", "Unit price", (l) => dash(money(l.price)), (l) => l.price ?? 0, { type: "number", width: 144 }),
  col("total", "Total", (l) => dash(money(l.total)), (l) => l.total ?? 0, { type: "number", width: 120 }),
  col("status", "Status", (l) => (l.status ? { label: l.status, tone: statusTone(l.status) } : "—"), (l) => l.status ?? "", { type: "status", width: 136 }),
  col("beneficiary", "Beneficiary", (l) => (l.beneficiary ? <PersonLink person={l.beneficiary} /> : "—"), (l) => l.beneficiary?.name ?? "", { width: 168 }),
];

const PRODUCT_COLUMNS = [
  col("product", "Product", (l) => dash(l.product || l.category), null, { width: 220 }),
  col("lineType", "Type", (l) => (l.productType === "Merchandising" ? "Merchandising" : "E-commerce")),
  col("brand", "Brand", (l) => dash(l.brand)),
  col("category", "Category", (l) => dash(l.category)),
  col("productId", "Product ID", (l) => dash(l.productId)),
  col("quantity", "Quantity", (l) => dash(l.quantity), (l) => l.quantity ?? 0, { type: "number", width: 136 }),
  col("unitPrice", "Unit price", (l) => dash(money(l.price)), (l) => l.price ?? 0, { type: "number", width: 144 }),
  col("priceExclTax", "Price excl. tax", (l) => dash(money(l.priceExclTax)), (l) => l.priceExclTax ?? 0, { type: "number", width: 160 }),
  col("total", "Total", (l) => dash(money(l.total)), (l) => l.total ?? 0, { type: "number", width: 120 }),
  col("status", "Status", (l) => (l.status ? { label: l.status, tone: statusTone(l.status) } : "—"), (l) => l.status ?? "", { type: "status", width: 136 }),
  col("statusDetail", "Status detail", (l) => dash(l.statusDetail)),
  col("gift", "Gift", (l) => yesNo(l.isGift), null, { width: 96 }),
  col("coupon", "Coupon", (l) => dash(l.coupon)),
  col("orderLocation", "Order location", (l) => dash(l.orderLocation)),
  col("orderedAt", "Ordered at", (l) => dash(formatDateTime(l.orderedAt)), (l) => +new Date(l.orderedAt || 0), { width: 168 }),
  col("beneficiary", "Beneficiary", (l) => (l.beneficiary ? <PersonLink person={l.beneficiary} /> : "—"), (l) => l.beneficiary?.name ?? "", { width: 168 }),
];

/* Label over value — the one field format of the app. Never hides a field. */
function SummaryGrid({ fields }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px 24px" }}>
      {fields.map(([label, value]) => (
        <div key={label} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textMuted }}>{label}</span>
          <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textStrong, overflowWrap: "anywhere" }}>{dash(value)}</span>
        </div>
      ))}
    </div>
  );
}

function LinesTable({ lines, columns }) {
  const [sort, setSort] = useState({ key: null, dir: "asc" });
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? lines.filter((l) => columns.some((c) => String(c.sort(l) ?? "").toLowerCase().includes(q)))
    : lines;
  const sorted = (() => {
    if (!sort.key) return filtered;
    const c = columns.find((x) => x.key === sort.key);
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = c.sort(a);
      const bv = c.sort(b);
      return (typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv))) * dir;
    });
  })();
  return (
    <Table
      columns={columns}
      rows={sorted}
      rowId={(l) => l._i}
      cell={(l, key) => columns.find((c) => c.key === key).show(l)}
      sortKey={sort.key}
      sortDir={sort.dir}
      onSort={(key) => setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))}
      toolbar={lines.length > 5 ? { search: query, onSearchChange: setQuery } : undefined}
      minColumnWidth={152}
      emptyState={(
        <div style={{ padding: 32, ...TY.bodySm, color: DS.textMuted, fontFamily: DS.ff }}>No line matches “{query}”</div>
      )}
    />
  );
}

export default function PurchaseModal({ purchase, onClose }) {
  const lines = (purchase?.lines ?? []).map((l, i) => ({ ...l, _i: `l${i}` }));
  const tickets = lines.filter((l) => l.productType === "Ticket");
  const products = lines.filter((l) => l.productType !== "Ticket");
  const tabs = [
    tickets.length > 0 && { value: "tickets", label: `Tickets (${tickets.length})` },
    products.length > 0 && { value: "products", label: `Products (${products.length})` },
  ].filter(Boolean);
  const [tab, setTab] = useState(null);
  if (!purchase) return null;
  const p = purchase;
  const active = tabs.some((t) => t.value === tab) ? tab : tabs[0]?.value;
  /* Purchase-level fields repeat on every line that has them: take the first filled one. */
  const pick = (k) => lines.map((l) => l[k]).find((v) => v != null && v !== "" && v !== "—");
  const sumOf = (list) => money(list.filter((l) => !String(l.status).toLowerCase().startsWith("cancel")).reduce((s, l) => s + (l.total ?? 0), 0));

  return (
    <Modal
      open
      variant="center"
      width={1080}
      onClose={onClose}
      title={`Purchase ${p.purchaseNumber || p.id}`}
      subtitle={`${formatDate(p.purchaseDate) ?? "—"} · ${p.lines.length} line${p.lines.length === 1 ? "" : "s"} · ${money(p.total)}`}
      footer={<div style={{ marginLeft: "auto" }}><Btn type="Tertiary" onClick={onClose}>Close</Btn></div>}
    >
      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.brandPrimary }}>Purchase</span>
          <SummaryGrid fields={[
            ["Purchase date", formatDate(p.purchaseDate)],
            ["Purchase number", p.purchaseNumber],
            ["Purchase ID", p.id],
            ["Status", <StatusText key="s" status={p.status} />],
            ["Line type", p.types.join(", ")],
            ["Sales channel", p.salesChannel],
            ["Items", p.items],
            ["Total amount", money(p.total)],
            ["Order status", p.orderStatus],
            ["Payment type", p.paymentType],
            ["Payment status", p.paymentStatus],
            ["Coupon", p.coupon],
            ["Connector", pick("connector")],
            ["Order period", pick("orderPeriod")],
            ["Last update", formatDateTime(pick("orderUpdatedAt"))],
            ["Imported at", formatDateTime(pick("importedAt"))],
          ]} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
            <Tabs value={active} onChange={setTab} tabs={tabs} />
            <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, paddingBottom: 10 }}>
              {active === "tickets" ? `${tickets.reduce((s, l) => s + (l.quantity ?? 0), 0)} tickets · ${sumOf(tickets)}`
                : `${products.reduce((s, l) => s + (l.quantity ?? 0), 0)} items · ${sumOf(products)}`}
            </span>
          </div>
          {active === "tickets" && <LinesTable key="t" lines={tickets} columns={TICKET_COLUMNS} />}
          {active === "products" && <LinesTable key="p" lines={products} columns={PRODUCT_COLUMNS} />}
        </div>
      </div>
    </Modal>
  );
}
