import {DS, CHIPS} from "./designSystem"
import { referentialFilters } from "../features/Admin/contactFieldsMock"
import contactsData from "../../contacts.json"

// ─── CHANNEL SCOPES ───────────────────────────────────────────────────────────
// Used by the consumptions anchor to scope metrics to a single channel.
export const CHANNEL_SCOPES = [
  { id: "all",           label: "All channels"  },
  { id: "ticketing",     label: "Ticketing"     },
  { id: "ecommerce",     label: "E-commerce"    },
  { id: "subscriptions", label: "Subscriptions" },
];

// ─── CHANNEL-SPECIFIC EXTRA FIELDS FOR CONSUMPTIONS ──────────────────────────
// Injected into the refinement picker when a channel scope is active.
export const CONSUMPTIONS_CHANNEL_FIELDS = {
  all: [],
  ticketing: [
    { id: "eventName",          label: "Event name",          type: "string" },
    { id: "representationName", label: "Representation",      type: "string" },
    { id: "representationDate", label: "Representation date", type: "date"   },
    { id: "season",             label: "Season",              type: "string" },
    { id: "venue",              label: "Venue",               type: "string" },
  ],
  ecommerce: [
    { id: "productName",     label: "Product name", type: "string" },
    { id: "productCategory", label: "Category",     type: "string" },
  ],
  subscriptions: [
    { id: "subscriptionName", label: "Plan name",    type: "string" },
    { id: "renewalDate",      label: "Renewal date", type: "date"   },
  ],
};



/* Season of a subscription, from its start date: a season runs August → June,
   so a start in Aug–Dec 2025 or Jan–Jun 2026 is "2025-26". */
export const seasonOf = (iso) => {
  if (!iso) return "";
  const [y, m] = iso.split("-").map(Number);
  const first = m >= 8 ? y : y - 1;
  return `${first}-${String(first + 1).slice(2)}`;
};

/* Package status (spec): cancelled when the order was cancelled or refunded;
   otherwise upcoming / active / expired against the prototype's "today". */
const STATUS_TODAY = "2026-06-05";
const packageStatus = (l) => {
  if (["Cancelled", "Refunded"].includes(l.order_status)) return "Cancelled";
  if (l.subscription_start_date > STATUS_TODAY) return "Upcoming";
  if (l.subscription_end_date < STATUS_TODAY) return "Expired";
  return "Active";
};

/* "Values from data": a multi-select lists the distinct values its source holds
   — here, the contacts' subscription lines (contacts.json → subscriptions[]). */
const SUB_LINES = (Array.isArray(contactsData) ? contactsData : []).flatMap((c) => c.subscriptions ?? []);
const subValues = (tech) => [...new Set(SUB_LINES.map((l) => l[tech]).filter((v) => v && v !== "None"))].sort();

// ─── FILTER CATALOGUE (segmentation spec, 2026-10) ────────────────────────────
// Every object below merges the spec's filter list into the filters the
// builder already had: existing ids are KEPT (saved segments and use cases rely
// on them) and relabelled / regrouped to the spec where they match; the spec's
// other filters are added. Per field:
//   group   section heading in the field picker (spec "group")
//   status  spec status — live · spec · proposed · to_add · shared
//           (reference only, not shown)
//   tech    source field the prototype data reads (Subscriptions mock lines)
//   derive  computes a front-only value from a data line
//   metric  contact-level metric computed over all lines ("min" / "max" of tech)
//   anchorOnly  drives an anchor ("Has made a purchase"…) but is not offered
//           in the field picker
// Spec types map to the builder's: text → string, list with open values →
// string (several typed values), list/enum with known values → enum,
// boolean → enum Yes / No. Choice lists for `values_from` fields are
// illustrative until the real values come from the data.
const YES_NO = ["Yes", "No"];

/* "Order conditions" — the order-level filters the spec shares from All
   purchases into every activity (Ticketing, E-commerce, Registrations,
   Subscription). `skip` drops the ones an object already carries under its own
   id; `extra` overrides a definition for that object. */
const ORDER_CONDITIONS = [
  { id: "orderDate",     label: "Order date",     type: "date" },
  { id: "orderStatus",   label: "Order status",   type: "enum", choices: ["Completed", "Pending", "Cancelled", "Refunded"] },
  { id: "paymentStatus", label: "Payment status", type: "enum", choices: ["Paid", "Unpaid", "Partially paid", "Refunded"] },
  { id: "paymentType",   label: "Payment type",   type: "enum", choices: ["Credit card", "PayPal", "Direct debit", "Cash", "Gift card"] },
  { id: "coupon",        label: "Coupon",         type: "string" },
  { id: "salesChannel",  label: "Sales channel",  type: "enum", choices: ["Online shop", "Website", "Box office", "Call centre", "Partner"] },
  { id: "orderLocation", label: "Order location", type: "string" },
  { id: "orderPeriod",   label: "Order period",   type: "enum", choices: ["Pre-sale", "Regular sale", "Renewal campaign", "Last minute"] },
  { id: "connector",     label: "Connector",      type: "enum", choices: ["SecuTix", "Weezevent", "Shopify", "Ticketmaster"] },
];
const orderConditions = ({ skip = [], extra = {}, group = "Order conditions" } = {}) => ORDER_CONDITIONS
  .filter((f) => !skip.includes(f.id))
  .map((f) => ({ ...f, ...(extra[f.id] ?? {}), level: "any", group, status: "shared" }));

// ─── E-COMMERCE, FROM THE FIELD REFERENTIAL ──────────────────────────────────
/* The E-commerce filters are the referential fields Public mapped to the
   E-commerce category and the tenant switched on, named as the tenant set them
   (B2C admin › Seg. Engine). Saved segments keep their field ids: a referential
   field takes its former engine id when it had one, else "<tab>.<key>". */
const ENGINE_ID = {
  "ticket.type_of": "lineStatus", "ticket.is_gift": "isGift", "ticket.supplier": "supplier",
  "purchase.order_status_specification": "statusDetail",
  "product.title": "productName", "product.brand": "productBrand", "product.category": "productCategory",
  "product.product_type": "productType", "product.amount": "unitPrice", "product.price_ex_tax": "priceExclTax",
  "purchase.purchase_date": "purchaseDate", "purchase.order_status": "orderStatus",
  "purchase.payment_status": "paymentStatus", "purchase.payment_type": "paymentType",
  "purchase.coupon_title": "coupon", "purchase.order_location": "orderLocation",
  "purchase.order_period": "orderPeriod", "purchase.origin": "connector",
};
/* Values offered in the E-commerce filters for fields the referential stores
   as text. An enum picks from the list; a text field suggests these values and
   still accepts any typed one. Lists with their own options (order status,
   payment…) come from the referential. */
const ENGINE_VALUES = {
  productName: { choices: ["Home jersey 2026/27", "Away jersey 2026/27", "Kids jersey 2026/27", "Club scarf", "Signed ball", "Training hoodie", "Supporter cap", "Club mug"] },
  productBrand: { choices: ["Adidas", "Nike", "Puma", "Club Store"] },
  productCategory: { type: "enum", choices: ["Apparel", "Accessories", "Memorabilia", "Food & drinks"] },
  productType: { type: "enum", choices: ["E-commerce item"] },
  supplier: { type: "enum", choices: ["Web shop", "Mobile app", "Box office"] },
  coupon: { choices: ["BLACKFRIDAY26", "MEMBER10", "WELCOME15"] },
  orderLocation: { choices: ["Online store", "Stadium shop"] },
  statusDetail: { choices: ["Partially refunded", "Size exchange", "Awaiting stock", "Delivered to pickup point"] },
};
const ENGINE_TYPE = {
  string: "string", text: "string", select: "enum", boolean: "enum",
  integer: "number", float: "number", date: "date", datetime: "date",
};
// The E-commerce filter picker follows this order; anything else comes after, A to Z.
const ECOMMERCE_TOP = [
  "lineStatus", "productName", "productType", "productCategory", "productBrand", "unitPrice", "priceExclTax",
  "relation", "purchaseDate", "orderStatus", "statusDetail", "paymentStatus", "paymentType", "coupon",
  "supplier", "orderLocation", "orderPeriod", "connector", "isGift", "purchaseCount",
];
const top = (id) => (ECOMMERCE_TOP.includes(id) ? { top: ECOMMERCE_TOP.indexOf(id) } : {});
const fromReferential = (category) => referentialFilters(category).map((f) => {
  const id = ENGINE_ID[`${f.tab}.${f.key}`] ?? `${f.tab}.${f.key}`;
  const own = f.type === "boolean" ? YES_NO : f.values?.map((v) => v.label);
  const choices = own ?? ENGINE_VALUES[id]?.choices;
  const type = own ? "enum" : (ENGINE_VALUES[id]?.type ?? ENGINE_TYPE[f.type] ?? "string");
  return {
    id, label: f.name, type, ...(choices ? { choices } : {}), level: "any", status: "referential",
    ...top(id),
  };
});
// Built into the engine: the role and the number of orders.
const ecommerceFields = () => [
  { id: "relation",      label: "Relation",           type: "enum",   level: "any", status: "proposed", choices: ["Buyer", "Beneficiary"], ...top("relation") },
  ...fromReferential("order"),
  { id: "purchaseCount", label: "Number of orders",   type: "number", level: "any", status: "spec", ...top("purchaseCount") },
  // Anchor only ("Has bought an e-commerce product") — not offered as a refinement.
  { id: "productCount",  label: "Number of products", type: "number", level: "product", status: "spec", anchorOnly: true },
];

// ─── DATA OBJECTS ─────────────────────────────────────────────────────────────
const DATA_OBJECTS = [
  // ── Contacts ────────────────────────────────────────────────────────────────
  {
    id: "contact",
    label: "Contacts",
    description: "Filter contacts by their profile attributes",
    chip: "chip1", ...CHIPS.chip1, // Purple
    fields: [
      // Identity
      { id: "email",             label: "Email",              type: "string", group: "Identity", status: "spec" },
      { id: "firstName",         label: "First name",         type: "string", group: "Identity", status: "spec" },
      { id: "lastName",          label: "Last name",          type: "string", group: "Identity", status: "spec" },
      // Account
      { id: "accountStatus",     label: "Account status",     type: "enum",   group: "Account", status: "spec", choices: ["Active", "Inactive", "Blocked"] },
      { id: "createdAt",         label: "Created on",         type: "date",   group: "Account", status: "spec" },
      { id: "crmSegments",       label: "CRM segments",       type: "string", group: "Account", status: "spec" },
      { id: "connector",         label: "Origin",             type: "enum",   group: "Account", status: "spec", choices: ["SecuTix", "Weezevent", "Shopify", "Ticketmaster"] },
      { id: "acquisitionSource", label: "Acquisition source", type: "enum",   group: "Account", choices: ["Web", "App", "Partner", "Event", "Referral", "Ticketing"] },
      { id: "tag",               label: "Tag",                type: "enum",   group: "Account", choices: ["VIP", "Patron", "Club friend"] },
      // Profile
      { id: "age",               label: "Age",                type: "number", group: "Profile", status: "spec" },
      { id: "gender",            label: "Gender",             type: "enum",   group: "Profile", status: "spec", choices: ["Male", "Female", "Other"] },
      { id: "language",          label: "Language",           type: "enum",   group: "Profile", status: "spec", choices: ["French", "English", "German", "Italian", "Spanish"] },
      { id: "civility",          label: "Civility",           type: "enum",   group: "Profile", choices: ["Mr.", "Mrs.", "Other"] },
      { id: "birthdate",         label: "Date of birth",      type: "date",   group: "Profile" },
      { id: "nationality",       label: "Nationality",        type: "string", group: "Profile" },
      // Location
      { id: "city",              label: "City",               type: "string", group: "Location", status: "spec" },
      { id: "zipcode",           label: "Postal code",        type: "string", group: "Location", status: "spec" },
      { id: "country",           label: "Country",            type: "enum",   group: "Location", status: "spec", choices: ["France", "Belgium", "Switzerland", "Italy", "United Kingdom", "Germany", "Spain"] },
      { id: "region",            label: "Region",             type: "string", group: "Location" },
      // Preferences — the former "Favourite …" fields keep their ids
      { id: "favoriteArtist",    label: "Preferred artists",        type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteAthlete",   label: "Preferred athletes",       type: "string", group: "Preferences", status: "spec" },
      { id: "preferredBrands",   label: "Preferred brands",         type: "string", group: "Preferences", status: "spec" },
      { id: "preferredCategories", label: "Preferred categories",   type: "string", group: "Preferences", status: "spec" },
      { id: "preferredChannel",  label: "Preferred channel",        type: "enum",   group: "Preferences", status: "spec", choices: ["Email", "SMS", "Phone", "Postal mail"] },
      { id: "preferredEvents",   label: "Preferred events",         type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteVenue",     label: "Preferred locations",      type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteGenre",     label: "Preferred music styles",   type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteSport",     label: "Preferred sports",         type: "string", group: "Preferences", status: "spec" },
      { id: "preferredSubcategories", label: "Preferred subcategories", type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteClub",      label: "Preferred teams",          type: "string", group: "Preferences", status: "spec" },
      { id: "favoriteTimeSlot",  label: "Preferred timeslot",       type: "enum",   group: "Preferences", status: "spec", choices: ["Morning", "Afternoon", "Evening", "Night"] },
      { id: "preferredTransportation", label: "Preferred transportation", type: "enum", group: "Preferences", status: "spec", choices: ["Public transport", "Car", "Bike", "On foot"] },
      { id: "favoritePlayer",    label: "Favourite player",         type: "string", group: "Preferences" },
      // Consent
      { id: "emailOptIn",        label: "Email opt-in",       type: "enum",   group: "Consent", status: "spec", choices: YES_NO },
      { id: "validEmail",        label: "Valid email",        type: "enum",   group: "Consent", status: "spec", choices: YES_NO },
      // Scores
      { id: "rfmScore",          label: "RFM score",          type: "number", group: "Scores" },
      { id: "engagementScore",   label: "Engagement score",   type: "number", group: "Scores" },
    ],
  },

  // ── All purchases (formerly "Purchase summary") ─────────────────────────────
  // Every order, all channels. Channel scope token on the anchor unlocks
  // CONSUMPTIONS_CHANNEL_FIELDS[scope]. Counts in orders.
  {
    id: "consumptions",
    label: "All purchases",
    description: "Filter by orders or spending, across all channels",
    chip: "chip3", ...CHIPS.chip3, // Amber
    fields: [
      // Order
      ...ORDER_CONDITIONS.map((f) => ({ ...f, group: "Order", status: "spec" })),
      // Order content
      { id: "orderAmount",          label: "Order amount",            type: "number", group: "Order content", status: "spec" },
      { id: "includesGift",         label: "Includes a gift",         type: "enum",   group: "Order content", status: "proposed", choices: YES_NO },
      { id: "boughtForSomeoneElse", label: "Bought for someone else", type: "enum",   group: "Order content", status: "proposed", choices: YES_NO },
      // Totals — existing ids kept
      { id: "firstPurchaseDate",    label: "First purchase date",     type: "date",   group: "Totals", status: "spec" },
      { id: "lastPurchaseDate",     label: "Last purchase date",      type: "date",   group: "Totals", status: "spec" },
      { id: "purchaseCount",        label: "Number of orders",        type: "number", group: "Totals", status: "spec" },
      { id: "totalAmount",          label: "Total spend",             type: "number", group: "Totals", status: "spec" },
      { id: "averageBasketValue",   label: "Average basket",          type: "number", group: "Totals", status: "spec" },
      { id: "categoriesBought",     label: "Categories bought",       type: "enum",   group: "Totals", status: "proposed", choices: ["Ticketing", "E-commerce", "Registrations", "Subscription"] },
      { id: "numberOfCategoriesBought", label: "Number of categories bought", type: "number", group: "Totals", status: "proposed" },
      { id: "mainCategory",         label: "Main category",           type: "enum",   group: "Totals", status: "proposed", choices: ["Ticketing", "E-commerce", "Registrations", "Subscription"] },
      { id: "seasonsWithAPurchase", label: "Seasons with a purchase", type: "number", group: "Totals", status: "proposed" },
      { id: "purchaseDelay",        label: "Average days between orders", type: "number", group: "Totals", status: "proposed" },
      { id: "recency",              label: "Days since last purchase",    type: "number", group: "Totals" },
      { id: "receivedFromOthers",   label: "Received from others",    type: "enum",   group: "Totals", status: "proposed", choices: YES_NO },
      { id: "loyaltyScore",         label: "Loyalty score",           type: "number", group: "Totals", status: "spec" },
      // Channel-specific fields injected at render time from CONSUMPTIONS_CHANNEL_FIELDS
    ],
  },

  // ── Ticketing ───────────────────────────────────────────────────────────────
  // Two anchor levels — ticket / purchase. Fields are flat (level "any") and
  // shown whatever the anchor; the two counts swap with the level.
  {
    id: "ticket",
    label: "Ticketing",
    description: "Filter by representations, tickets or purchases — event, type, seat, or date",
    chip: "chip2", ...CHIPS.chip2, // Teal
    fields: [
      // Role — no Relation condition = Buyer, so older segments keep their meaning.
      { id: "relation",            label: "Relation",               type: "enum",   level: "any", group: "Role", status: "spec", choices: ["Buyer", "Beneficiary"] },
      // Event
      { id: "eventName",           label: "Event name",             type: "string", level: "any", group: "Event", status: "live" },
      { id: "eventType",           label: "Event type",             type: "string", level: "any", group: "Event", status: "live" },
      { id: "eventStartDate",      label: "Event start date",       type: "date",   level: "any", group: "Event", status: "live" },
      { id: "eventEndDate",        label: "Event end date",         type: "date",   level: "any", group: "Event", status: "live" },
      { id: "season",              label: "Season",                 type: "string", level: "any", group: "Event", status: "live" },
      { id: "representationName",  label: "Representation",         type: "string", level: "any", group: "Event", status: "live" },
      { id: "representationDate",  label: "Representation date",    type: "date",   level: "any", group: "Event", status: "live" },
      { id: "venue",               label: "Venue",                  type: "string", level: "any", group: "Event", status: "live" },
      // New filters — multi-selects whose values are read from the tenant's data
      // (representation_params). The lists below stand in for those values.
      { id: "eventBrand",          label: "Brand",                  type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Saison Danse", "Nuits de Fourvière", "Jazz à Vienne", "Opéra de Lyon"] },
      { id: "artists",             label: "Artists",                type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Angèle", "Stromae", "Ibrahim Maalouf", "Ballet de l’Opéra de Lyon", "Orchestre National de Lyon"] },
      { id: "headliners",          label: "Headliners",             type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Stromae", "Angèle", "Ballet de l’Opéra de Lyon"] },
      { id: "musicStyles",         label: "Music styles",           type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Classical", "Pop", "Jazz", "Rock", "Electro"] },
      { id: "audience",            label: "Audience",               type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Family", "Adults", "Young audience", "Schools"] },
      { id: "eventGroup",          label: "Group",                  type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Grande salle", "Petite salle", "Amphithéâtre"] },
      { id: "subcategory",         label: "Subcategory",            type: "enum",   level: "any", group: "Event", status: "spec", choices: ["Ballet", "Opera", "Concert", "Match", "Theatre"] },
      // Ticket — the pricing formula is a tariff name, so a choice list (spec note), not a number
      { id: "ticketCategory",      label: "Ticket category",        type: "string", level: "any", group: "Ticket", status: "live" },
      { id: "ticketStatus",        label: "Ticket status",          type: "enum",   level: "any", group: "Ticket", status: "live", choices: ["Reserved", "Sold", "Refunded", "Cancelled"] },
      { id: "ticketPrice",         label: "Ticket pricing formula", type: "enum",   level: "any", group: "Ticket", status: "live", choices: ["Full price", "Reduced", "Youth", "Senior", "Group", "Invitation"] },
      { id: "access",              label: "Access",                 type: "enum",   level: "any", group: "Ticket", status: "spec", choices: ["Main entrance", "North gate", "South gate", "VIP entrance"] },
      // Wallet — status of the ticket's pass, sent back by the wallet provider
      // (Destinations spec §4; stored as ticket_params wallet_pass_status / wallet_provider / wallet_installed_at).
      { id: "walletPassStatus",    label: "Wallet pass",            type: "enum",   level: "any", group: "Wallet", status: "spec", choices: ["Installed", "Not installed", "Uninstalled"] },
      { id: "walletProvider",      label: "Wallet provider",        type: "enum",   level: "any", group: "Wallet", status: "spec", choices: ["The Wallet Crew"] },
      { id: "walletInstalledAt",   label: "Pass installed date",    type: "date",   level: "any", group: "Wallet", status: "spec" },
      // Product
      { id: "priceExclTax",        label: "Price excl. tax",        type: "number", level: "any", group: "Product", status: "spec" },
      { id: "specification",       label: "Specification",          type: "enum",   level: "any", group: "Product", status: "spec", choices: ["Orchestra, row F", "Balcony", "Standing", "Box"] },
      // Order — line-level order fields
      { id: "purchaseDate",        label: "Purchase date",          type: "date",   level: "any", group: "Order", status: "live" },
      { id: "supplier",            label: "Sales channel",          type: "string", level: "any", group: "Order", status: "live" },
      // Summary — counts used by anchors and as refinements
      { id: "ticketCount",         label: "Number of tickets",          type: "number", level: "purchase", group: "Summary", status: "to_add" },
      // Anchor only ("Has made a purchase") — not offered as a refinement.
      { id: "purchaseCount",       label: "Number of purchases",        type: "number", level: "ticket",   group: "Summary", status: "live", anchorOnly: true },
      { id: "representationCount", label: "Number of representations",  type: "number", level: "any",      group: "Summary", status: "live" },
      { id: "eventCount",          label: "Number of events",           type: "number", level: "any",      group: "Summary", status: "live" },
      // Order conditions — shared; Purchase date / Sales channel already above.
      // Coupon stays free text; Order location is a multi-select here.
      ...orderConditions({
        skip: ["orderDate", "salesChannel"],
        extra: { orderLocation: { type: "enum", choices: ["Online", "Box office", "Call centre"] } },
      }),
    ],
  },

  // ── E-commerce ──────────────────────────────────────────────────────────────
  // Two anchor levels — purchase (orders) / product (order lines). Its filters
  // come from the B2C field referential (see ECOMMERCE_FIELDS below); only the
  // role and the counts are built into the engine.
  {
    id: "order",
    label: "E-commerce",
    description: "Filter by products or orders — item, category, price or status",
    chip: "chip4", ...CHIPS.chip4, // Pink
    get fields() { return ecommerceFields(); },
  },

  // ── Registrations (new) ─────────────────────────────────────────────────────
  // Two anchor levels — registration / activity. Same model as Ticketing.
  {
    id: "registration",
    label: "Registrations",
    description: "Filter by registrations to activities — workshop, session, location or date",
    chip: "chip9", ...CHIPS.chip9, // Orange
    fields: [
      // Role and line status — outside the filter list, kept: Relation is on
      // every purchase object and Status carries the "Sold" default of use cases.
      { id: "relation",              label: "Relation",                 type: "enum",   level: "any", group: "Role",       status: "spec", choices: ["Buyer", "Beneficiary"] },
      { id: "lineStatus",            label: "Status",                   type: "enum",   level: "any", group: "Role",       status: "spec", choices: ["Reserved", "Sold", "Refunded", "Cancelled"] },
      // Activity
      { id: "activityTitle",         label: "Activity title",           type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Yoga at the museum", "Pottery workshop", "Family guided tour", "Pilates in the garden"] },
      { id: "season",                label: "Season",                   type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["2025-26", "2026-27"] },
      { id: "activityType",          label: "Activity type",            type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Workshop", "Course", "Guided tour"] },
      { id: "category",              label: "Category",                 type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Sport", "Art", "Kids"] },
      { id: "subcategory",           label: "Subcategory",              type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Yoga", "Ceramics", "Pilates"] },
      { id: "activityGroup",         label: "Group",                    type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Wellbeing", "Family"] },
      { id: "brand",                 label: "Brand",                    type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Musée en mouvement"] },
      { id: "specification",         label: "Session specification",    type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Beginners", "Mat provided"] },
      { id: "sessionDate",           label: "Session date",             type: "date",   level: "any", group: "Activity",   status: "spec" },
      { id: "location",              label: "Activity location",        type: "enum",   level: "any", group: "Activity",   status: "spec", choices: ["Musée des Confluences"] },
      // Price
      { id: "price",                 label: "Price",                    type: "number", level: "any", group: "Price",      status: "spec" },
      { id: "priceExclTax",          label: "Price excl. tax",          type: "number", level: "any", group: "Price",      status: "spec" },
      // Summary — computed over the matched registrations
      { id: "firstRegistrationDate", label: "First registration date",  type: "date",   level: "any", group: "Summary",    status: "spec" },
      { id: "lastRegistrationDate",  label: "Last registration date",   type: "date",   level: "any", group: "Summary",    status: "spec" },
      { id: "activityCount",         label: "Number of activities",     type: "number", level: "any", group: "Summary",    status: "spec" },
      { id: "sessionCount",          label: "Number of sessions",       type: "number", level: "any", group: "Summary",    status: "spec" },
      // Anchor only ("Has registered") — not offered as a refinement.
      { id: "registrationCount",     label: "Number of registrations",  type: "number", level: "any", group: "Summary",    status: "spec", anchorOnly: true },
      // Attendance — scans (consumptions), the only proof of attendance
      { id: "scanDate",              label: "Session scan date",        type: "date",   level: "any", group: "Attendance", status: "spec" },
      { id: "scanCount",             label: "Number of session scans",  type: "number", level: "any", group: "Attendance", status: "spec" },
      // Order — the shared order conditions, with this object's sample values
      ...orderConditions({
        group: "Order",
        extra: {
          orderStatus:   { choices: ["Completed", "Pending", "Cancelled"] },
          paymentStatus: { choices: ["Paid", "Pending", "Refunded"] },
          paymentType:   { choices: ["PayPal", "Credit card"] },
          salesChannel:  { choices: ["Website", "Box office"] },
          orderLocation: { type: "enum", choices: ["Online", "Museum desk"] },
          orderPeriod:   { choices: ["Regular sale", "Pre-sale"] },
          connector:     { choices: ["Billetweb", "Weezevent"] },
        },
      }),
    ],
  },

  // ── Subscription ────────────────────────────────────────────────────────────
  // One anchor level — the subscription (memberships). Fields read the
  // contact's subscription LINES (contacts.json → subscriptions[]) through
  // `tech` / `derive`; `metric` fields are computed over all of a contact's
  // lines. Technical ids and sync fields stay in the data but are not offered.
  // Cancelled and refunded lines never count unless the filter targets order
  // or payment status (evaluator in Contacts.jsx).
  {
    id: "subscription",
    label: "Subscription",
    description: "Filter by memberships — package, status, dates or order",
    chip: "chip6", ...CHIPS.chip6, // Sky
    fields: [
      // Role — read on the anchor line: a gift bought for someone else makes the
      // contact the buyer only; otherwise they are both buyer and member.
      { id: "relation",              derive: (l) => (l.is_buyer_and_receiver ? ["Buyer", "Beneficiary"] : ["Buyer"]),
                                                                       label: "Relation",              type: "enum",   level: "any", group: "Role", status: "spec", choices: ["Buyer", "Beneficiary"] },
      // Membership — multi-selects list the values found in the data.
      { id: "subscriptionTitle",     tech: "subscription_title",       label: "Package title",         type: "enum",   level: "any", group: "Membership", status: "spec", choices: subValues("subscription_title") },
      { id: "packageType",           tech: "package_type",             label: "Package type",          type: "enum",   level: "any", group: "Membership", status: "spec", choices: subValues("package_type") },
      { id: "subscriptionStatus",    derive: (l) => packageStatus(l),  label: "Package status",        type: "enum",   level: "any", group: "Membership", status: "spec",
        choices: ["Active", "Upcoming", "Expired", "Cancelled"] },
      { id: "subscriptionStartDate", tech: "subscription_start_date",  label: "Package start",         type: "date",   level: "any", group: "Membership", status: "spec" },
      { id: "subscriptionEndDate",   tech: "subscription_end_date",    label: "Package end",           type: "date",   level: "any", group: "Membership", status: "spec" },
      { id: "linkedTickets",         tech: "linked_tickets",           label: "Linked tickets",        type: "number", level: "any", group: "Membership", status: "spec" },
      // The subscription line itself (tickets.type_of) — carries the "Sold" default of the use cases.
      { id: "lineStatus",            tech: "order_status",             label: "Status",                type: "enum",   level: "any", group: "Membership", status: "spec", choices: ["Reserved", "Sold", "Refunded", "Cancelled"] },
      // Summary — counts and contact metrics over the matching anchors
      { id: "subscriptionCount",                                       label: "Number of memberships", type: "number", level: "any", group: "Summary", status: "spec" },
      { id: "firstMembershipDate",   tech: "order_date", metric: "min", label: "First membership date", type: "date",  level: "any", group: "Summary", status: "spec" },
      { id: "lastMembershipDate",    tech: "order_date", metric: "max", label: "Last membership date",  type: "date",  level: "any", group: "Summary", status: "spec" },
      // Order conditions — shared with All purchases, read on the anchor's order
      { id: "orderDate",             tech: "order_date",               label: "Order date",            type: "date",   level: "any", group: "Order conditions", status: "shared" },
      { id: "orderStatus",           tech: "order_status",             label: "Order status",          type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("order_status") },
      { id: "paymentStatus",         tech: "payment_status",           label: "Payment status",        type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("payment_status") },
      { id: "paymentType",           tech: "payment_type",             label: "Payment type",          type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("payment_type") },
      { id: "couponTitle",           tech: "coupon_title",             label: "Coupon",                type: "string", level: "any", group: "Order conditions", status: "shared" },
      { id: "subscriptionSource",    tech: "subscription_source",      label: "Sales channel",         type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("subscription_source") },
      { id: "orderLocation",         tech: "order_pointofsale",        label: "Order location",        type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("order_pointofsale") },
      { id: "orderPeriod",           tech: "order_period",             label: "Order period",          type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("order_period") },
      { id: "connector",             tech: "connector",                label: "Connector",             type: "enum",   level: "any", group: "Order conditions", status: "shared", choices: subValues("connector") },
    ],
  },

  {
    id: "campaign",
    label: "Campaigns",
    description: "Filter contacts who received or interacted with a campaign",
    chip: "chip7", ...CHIPS.chip7, // Coral
    fields: [
      { id: "campaignCount", label: "Number of campaigns received", type: "number" },
      { id: "campaignName", label: "Campaign name", type: "string" },
      { id: "channelType",  label: "Channel",       type: "enum", choices: ["Email", "SMS", "Push", "Wallet"] },
      { id: "sentDate",     label: "Send date",     type: "date"   },
      { id: "hasOpened",    label: "Has opened",    type: "enum", choices: ["Yes", "No"] },
      { id: "hasClicked",   label: "Has clicked",   type: "enum", choices: ["Yes", "No"] },
      { id: "openDate",     label: "Open date",     type: "date"   },
      { id: "clickDate",    label: "Click date",    type: "date"   },
    ],
  },

  {
    id: "consent",
    label: "Consents",
    description: "Filter contacts by consent status",
    chip: "chip8", ...CHIPS.chip8, // Slate
    fields: [
      { id: "consentName",   label: "Consent name", type: "string" },
      { id: "channel",       label: "Channel",      type: "enum", choices: ["Email", "SMS", "Push", "Mail"] },
      { id: "consentStatus", label: "Status",       type: "enum", choices: ["Opt-in", "Opt-out"] },
      { id: "actionDate",    label: "Action date",  type: "date"  },
    ],
  },

  {
    id: "accessControl",
    label: "Access control",
    description: "Filter contacts by event attendance",
    chip: "chip5", ...CHIPS.chip5, // Lime
    fields: [
      { id: "accessPoint",      label: "Event",            type: "string" },
      { id: "numberOfControls", label: "Number of visits", type: "number" },
      { id: "createdAt",        label: "Visit date",       type: "date"   },
    ],
  },
];

export default DATA_OBJECTS;