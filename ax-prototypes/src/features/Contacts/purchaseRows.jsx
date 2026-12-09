/**
 * Purchase history, one row per PURCHASE: the rows and columns the shared
 * Table reads. The drawer that opens a purchase lives in PurchaseDrawer.jsx.
 */
import { DS } from "../../utils/designSystem";
import { Badge } from "../../components/Tag";
import { Tooltip } from "../../components/Tooltip";

export const formatDate = (s) => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-GB");
};
export const formatDateTime = (s) => {
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleDateString("en-GB")} ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};
export const money = (a) => (a == null ? null : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(a));
const isCancelled = (s) => String(s).toLowerCase().startsWith("cancel");
export const statusTone = (s) => {
  const v = String(s).toLowerCase();
  if (v.startsWith("cancel")) return DS.feedbackDanger;
  if (v.startsWith("partly")) return DS.feedbackWarning;
  return DS.feedbackSuccess;
};

/* Line type = the product type of the line, named after its segmentation group. */
export const LINE_TYPES = {
  Ticket: { label: "Ticketing", tone: "primary" },
  Merchandising: { label: "Merchandising", tone: "accent" },
  "E-commerce item": { label: "E-commerce", tone: "neutral" },
};
const toneOf = (label) => Object.values(LINE_TYPES).find((l) => l.label === label)?.tone ?? "neutral";
export const lineType = (t) => LINE_TYPES[t.productType] ?? { label: t.productType || "Other", tone: "neutral" };

/* The first non-empty value of a field across the purchase's lines — the
   purchase-level fields (channel, payment…) are repeated on every line. */
const first = (lines, k) => lines.map((l) => l[k]).find((v) => v != null && v !== "" && v !== "—");

export function buildPurchaseRows(tickets = []) {
  const byId = new Map();
  tickets.forEach((t) => {
    const id = t.purchaseId || `date-${t.purchaseDate}`;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(t);
  });
  return [...byId.entries()]
    .map(([id, lines]) => {
      const live = lines.filter((l) => !isCancelled(l.status));
      const status = live.length === 0 ? "Cancelled" : live.length === lines.length ? "Sold" : "Partly cancelled";
      const types = [...new Set(lines.map((l) => lineType(l).label))];
      const items = lines.reduce((s, l) => s + (l.quantity ?? 0), 0);
      const total = live.reduce((s, l) => s + (l.total ?? 0), 0);
      const p = {
        id, lines, status, types, items, total,
        purchaseDate: lines[0].purchaseDate,
        purchaseNumber: lines[0].purchaseNumber,
        salesChannel: first(lines, "salesChannel"),
        paymentType: first(lines, "paymentType"),
        paymentStatus: first(lines, "paymentStatus"),
        orderStatus: first(lines, "orderStatus"),
        coupon: first(lines, "coupon"),
      };
      return {
        id,
        purchase: p,
        _raw: {
          purchaseDate: +new Date(p.purchaseDate || 0),
          purchaseNumber: p.purchaseNumber || "",
          purchaseId: id,
          lineType: types.join(", "),
          salesChannel: p.salesChannel || "",
          paymentType: p.paymentType || "",
          paymentStatus: p.paymentStatus || "",
          orderStatus: p.orderStatus || "",
          coupon: p.coupon || "",
          items,
          totalAmount: total,
          status,
        },
        cells: {
          purchaseDate: formatDate(p.purchaseDate) ?? "—",
          purchaseNumber: p.purchaseNumber || "—",
          purchaseId: id,
          /* One badge per line type. A mixed purchase shows its first type and a
             "+n" badge; hovering it lists every type. */
          lineType: (
            <span style={{ display: "inline-flex", gap: 4, flexWrap: "nowrap" }}>
              <Badge tone={toneOf(types[0])}>{types[0]}</Badge>
              {types.length > 1 && (
                <Tooltip label={types.join(", ")}>
                  <span><Badge tone="neutral">+{types.length - 1}</Badge></span>
                </Tooltip>
              )}
            </span>
          ),
          salesChannel: p.salesChannel || "—",
          paymentType: p.paymentType || "—",
          paymentStatus: p.paymentStatus || "—",
          orderStatus: p.orderStatus || "—",
          coupon: p.coupon || "—",
          items,
          totalAmount: money(total),
          status: { label: status, tone: statusTone(status) },
        },
      };
    })
    .sort((a, b) => b._raw.purchaseDate - a._raw.purchaseDate);
}

export const PURCHASE_COLUMNS = [
  { key: "purchaseDate", label: "Purchase date", locked: true, width: 144 },
  { key: "purchaseNumber", label: "Purchase number", width: 184 },
  { key: "purchaseId", label: "Purchase ID", defaultHidden: true },
  { key: "lineType", label: "Line type" },
  { key: "salesChannel", label: "Sales channel", defaultHidden: true },
  { key: "paymentType", label: "Payment type", defaultHidden: true },
  { key: "paymentStatus", label: "Payment status", defaultHidden: true },
  { key: "orderStatus", label: "Order status", defaultHidden: true },
  { key: "coupon", label: "Coupon", defaultHidden: true },
  { key: "items", label: "Items", type: "number", width: 96, defaultHidden: true },
  { key: "totalAmount", label: "Total", type: "number", width: 112 },
  { key: "status", label: "Status", type: "status", width: 128 },
];

