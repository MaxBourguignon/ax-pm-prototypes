/**
 * Segment model — the data side of the segmentation engine, shared by the
 * Contacts page builder and the admin Segmentation use cases editor:
 * channel scopes, object anchors, operators, ids and empty segment/blocks.
 * A segment is { topLogic: "AND"|"OR", blocks: [{ id, logic, filters: [...] }] }.
 */
import DATA_OBJECTS from "../../../utils/dataObject";


// ─────────────────────────────────────────────────────────────────────────────
// 1. CHANNEL SCOPES & FIELD MAPS
// ─────────────────────────────────────────────────────────────────────────────

export const CHANNEL_SCOPES = [
  { id: "all", label: "All channels" },
  { id: "ticketing", label: "Ticketing" },
  { id: "ecommerce", label: "E-commerce" },
  { id: "subscriptions", label: "Subscriptions" },
];

export const CONSUMPTIONS_CHANNEL_FIELDS = {
  all: [],
  ticketing: [
    { id: "eventName", label: "Event name", type: "string" },
    { id: "representationName", label: "Representation", type: "string" },
    { id: "representationDate", label: "Representation date", type: "date" },
    { id: "season", label: "Season", type: "string" },
    { id: "venue", label: "Venue", type: "string" },
  ],
  ecommerce: [
    { id: "productName", label: "Product name", type: "string" },
    { id: "productCategory", label: "Category", type: "string" },
  ],
  subscriptions: [
    { id: "subscriptionName", label: "Plan name", type: "string" },
    { id: "renewalDate", label: "Renewal date", type: "date" },
  ],
};



// Returns refinement fields for a given object + anchor state.
// Ticket: fields tagged "any" always shown; count fields cross-referenced by level.
export const getRefinementFields = (objId, anchorLevel, channelScope = "all") => {
  const obj = DATA_OBJECTS.find(o => o.id === objId);
  if (!obj) return [];
  if (objId === "consumptions") {
    return [...obj.fields, ...(CONSUMPTIONS_CHANNEL_FIELDS[channelScope] ?? [])];
  }
  // Every activity (Ticketing, E-commerce, Registrations, Subscription) shares
  // one model: every "any" field, plus the count of the active anchor level.
  if (["ticket", "order", "registration", "subscription"].includes(objId)) {
    return obj.fields.filter(f => !f.anchorOnly && (f.level === "any" || f.level === anchorLevel));
  }
  return obj.fields;
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. OBJECT ANCHORS
// ─────────────────────────────────────────────────────────────────────────────

export const OBJECT_ANCHORS = {
  consumptions: {
    defaultLevel: "purchase",
    defaultChannelScope: "all",
    levels: {
      purchase: {
        positive: { label: "Has made a purchase", fieldId: "purchaseCount", op: "gte", val: "1" },
        negative: { label: "Has never made a purchase", fieldId: "purchaseCount", op: "eq", val: "0" },
      },
    },
  },
  ticket: {
    defaultLevel: "ticket",
    levels: {
      ticket: {
        positive: { label: "Has bought a ticket", fieldId: "ticketCount", op: "gte", val: "1", refinementLevelKey: "ticket" },
        negative: { label: "Has not bought a ticket", fieldId: "ticketCount", op: "eq", val: "0", refinementLevelKey: "ticket" },
      },
      purchase: {
        positive: { label: "Has made a purchase", fieldId: "purchaseCount", op: "gte", val: "1", refinementLevelKey: "purchase" },
        negative: { label: "Has never made a purchase", fieldId: "purchaseCount", op: "eq", val: "0", refinementLevelKey: "purchase" },
      },
    },
  },
  // E-commerce starts from the product only — no order-level anchor.
  order: {
    defaultLevel: "product",
    levels: {
      product: {
        positive: { label: "Has bought an e-commerce product", fieldId: "productCount", op: "gte", val: "1", refinementLevelKey: "product" },
        negative: { label: "Has not bought an e-commerce product", fieldId: "productCount", op: "eq", val: "0", refinementLevelKey: "product" },
      },
    },
  },
  subscription: {
    defaultLevel: "subscription",
    levels: {
      // One start only: the subscription (no purchase-level anchor).
      subscription: {
        positive: { label: "Has a subscription", fieldId: "subscriptionCount", op: "gte", val: "1", refinementLevelKey: "subscription" },
        negative: { label: "Has no subscription", fieldId: "subscriptionCount", op: "eq", val: "0", refinementLevelKey: "subscription" },
      },
    },
  },
  registration: {
    defaultLevel: "registration",
    levels: {
      registration: {
        positive: { label: "Has registered", fieldId: "registrationCount", op: "gte", val: "1", refinementLevelKey: "registration" },
        negative: { label: "Has never registered", fieldId: "registrationCount", op: "eq", val: "0", refinementLevelKey: "registration" },
      },
      activity: {
        positive: { label: "Has registered to an activity", fieldId: "activityCount", op: "gte", val: "1", refinementLevelKey: "activity" },
        negative: { label: "Has never registered to an activity", fieldId: "activityCount", op: "eq", val: "0", refinementLevelKey: "activity" },
      },
    },
  },
  campaign: {
    defaultLevel: "campaign",
    levels: {
      campaign: {
        positive: { label: "Has received a campaign", fieldId: "campaignCount", op: "gte", val: "1" },
        negative: { label: "Has not received a campaign", fieldId: "campaignCount", op: "eq", val: "0" },
      },
    },
  },
  consent: {
    defaultLevel: "consent",
    levels: {
      consent: {
        positive: { label: "Has consented", fieldId: "consentStatus", op: "is", val: "Opt-in" },
        negative: { label: "Has not consented", fieldId: "consentStatus", op: "is", val: "Opt-out" },
      },
    },
  },
  accessControl: {
    defaultLevel: "visit",
    levels: {
      visit: {
        positive: { label: "Has visited an event", fieldId: "numberOfControls", op: "gte", val: "1" },
        negative: { label: "Has not visited an event", fieldId: "numberOfControls", op: "eq", val: "0" },
      },
    },
  },
};

export const getAnchorConfig = (objId, level, polarity = "positive") =>
  OBJECT_ANCHORS[objId]?.levels?.[level]?.[polarity] ?? null;

export const makeDefaultAnchorFilter = (objId, uidFn) => {
  const anchor = OBJECT_ANCHORS[objId];
  if (!anchor) return null;
  const level = anchor.defaultLevel;
  const config = anchor.levels[level].positive;
  const scope = anchor.defaultChannelScope ?? null;
  return {
    id: uidFn(), objId,
    fieldId: config.fieldId, op: config.op, val: config.val,
    isAnchor: true, anchorPolarity: "positive", anchorLevel: level,
    ...(scope ? { channelScope: scope } : {}),
  };
};


// ─────────────────────────────────────────────────────────────────────────────
// 4. OPERATORS
// ─────────────────────────────────────────────────────────────────────────────

export const OPS = {
  string: [
    { v: "in", l: "in" }, { v: "not in", l: "not in" },
    { v: "is", l: "is equal to" }, { v: "is_not", l: "is not equal to" },
    { v: "contains", l: "contains" }, { v: "not_contains", l: "does not contain" },
    { v: "starts_with", l: "starts with" }, { v: "is_set", l: "is set" }, { v: "is_not_set", l: "is not set" },
  ],
  enum: [
    { v: "is", l: "is" }, { v: "is_not", l: "is not" },
    { v: "in", l: "is in list" }, { v: "is_set", l: "is set" }, { v: "is_not_set", l: "is not set" },
  ],
  number: [
    { v: "gte", l: "at least" }, { v: "gt", l: "more than" }, { v: "eq", l: "exactly" },
    { v: "neq", l: "is not equal to" },  // ← new
    { v: "lt", l: "less than" }, { v: "lte", l: "at most" }, { v: "between", l: "between" },
    { v: "is_set", l: "is set" }, { v: "is_not_set", l: "is not set" },
  ],

  date: [
    // absolute
    { v: "is", l: "is on" },
    { v: "is_today", l: "is today" },
    { v: "before", l: "before" },
    { v: "after", l: "after" },
    { v: "between", l: "between" },
    { v: "last_n_time", l: "in the last" },
    { v: "next_n_time", l: "in the next" },
    { v: "more_than_n_time_ago", l: "more than time ago" },
    { v: "exactly_n_time_ago", l: "exactly time ago" },
    { v: "in_time", l: "exactly in" },
    { v: "is_set", l: "is set" },
    { v: "is_not_set", l: "is not set" },
  ],
};

export const ANCHOR_OPS = [
  { v: "eq", l: "exactly" }, { v: "gte", l: "at least" }, { v: "gt", l: "more than" },
  { v: "lt", l: "less than" }, { v: "lte", l: "at most" },
];

// ─────────────────────────────────────────────────────────────────────────────
// 5. HELPERS
// ─────────────────────────────────────────────────────────────────────────────

let _uid = 1;
export const uid = () => String(_uid++);
export const noValue = (op) => ["is_set", "is_not_set", "is_today", "is_tomorrow", "was_yesterday", "is_this_week", "is_this_month"].includes(op);
export const getObj = (id) => DATA_OBJECTS.find((o) => o.id === id) ?? DATA_OBJECTS[0];
export const getField = (objId, fId) => { const o = getObj(objId); return o.fields.find((f) => f.id === fId) ?? o.fields[0]; };
export const getOps = (objId, fId) => OPS[getField(objId, fId).type] ?? OPS.string;
export const makeBlock = () => ({ id: uid(), logic: "AND", filters: [] });
export const makeSeg = () => ({ topLogic: "AND", blocks: [] });

