/**
 * Admin · B2C Admin · Contact fields — mock catalogue.
 *
 * One row per field a tenant can offer on its B2C objects (Contact, Ticket,
 * Representation, Product, Purchase).
 * A field's group is where it comes from — who it is offered to — not
 * whether it is on (that is the Activated switch):
 *
 *   Entity fields                native fields of the object, always on
 *   Mandatory fields             imposed on every tenant — on, locked
 *   Market fields                offered to the tenant's market only
 *   Sub-market fields            offered to the tenant's sub-market only
 *   Optional fields, all markets the shared catalogue, every market
 *
 * Per field:
 *   section   where it appears in the creation drawer — { id, pos } or null
 *             (null = "Hidden": not in the drawer)
 *   table     offered as a column of the object's table
 *   required  must be filled in the creation drawer
 *   brevo     synced to Brevo as a contact attribute
 *   tablePos  column position in the object's table (when table is on)
 *   requiredLocked  required and cannot be changed (the identifying field)
 *   values    the options of a select field — [{ value, label }], in order
 *   labels    the label per language ({ fr, en, … }); `label` is the EN one
 *   objects   its filter groups — the data object entities it belongs to (SEG_OBJECTS ids)
 *   filters   (every object but Contact) where it is offered as a filter in
 *             the segmentation engine: { [category]: displayed name } — one
 *             entry per category (Ticketing, Subscription…), {} = not a filter.
 *             Users see that name only, never a section.
 *   history   (every object but Contact) shown in the contact record's
 *             Purchase history table — those objects have no table or
 *             creation-drawer management of their own (section/table unused)
 *
 * Public admin (the Field referential) sees every market's fields; a tenant
 * only those of its own market (inTenantMarket).
 */

// The markets of the referential, as in DEV.
export const FIELD_MARKETS = [
  'Aqua center', 'Concert venue', 'Festival', 'Fitness', 'Museum with shop', 'Producer',
  'Ski resort', 'Sports club', 'Theatre', 'Theme park', 'Touristic place', 'Undefined market',
];

export const FIELD_TYPES = [
  'string', 'text', 'integer', 'float', 'boolean', 'date', 'datetime', 'select', 'phone', 'country',
  'Contact', 'Structure', 'Event',
];

// The languages a label is translated into, in DEV order.
export const LANGS = ['fr', 'en', 'de', 'es', 'it', 'pt', 'nl'];

export const CURRENT_MARKET = 'Theatre';
export const CURRENT_SUBMARKET = 'Private theatre';

export const FIELD_GROUPS = [
  { id: 'entity', label: 'Entity fields', dot: '#9AA4B2' },
  { id: 'mandatory', label: 'Mandatory fields', dot: '#F59E0B' },
  { id: 'market', label: 'Market fields', dot: '#3B6FF5' },
  { id: 'submarket', label: 'Sub-market fields', dot: '#84CC16' },
  { id: 'all', label: 'Optional fields, all markets', dot: '#9AA4B2' },
];

export const groupOf = (f) =>
  f.origin === 'entity' ? 'entity'
    : f.mandatory ? 'mandatory'
    : f.submarket ? 'submarket'
    : f.markets === 'all' ? 'all'
    : 'market';

// Entity and mandatory fields cannot be switched off.
export const isLocked = (f) => f.origin === 'entity' || !!f.mandatory;

export const inTenantMarket = (f) => f.markets === 'all' || f.markets.includes(CURRENT_MARKET);

// Market-specific fields per market — the counts on the market chips.
export const marketCounts = (fields) => Object.fromEntries(FIELD_MARKETS.map((m) =>
  [m, fields.filter((f) => Array.isArray(f.markets) && f.markets.includes(m)).length]));

// Keeps table positions 1…n after a field joins (appended last) or leaves.
export function compactTable(fields) {
  const order = fields.filter((f) => f.table)
    .sort((x, y) => (x.tablePos ?? Infinity) - (y.tablePos ?? Infinity))
    .map((f) => f.id);
  return fields.map((f) => ({ ...f, tablePos: f.table ? order.indexOf(f.id) + 1 : null }));
}

// The creation drawer's sections, in drawer order — per object.
export const SECTIONS = {
  contact: [
    { id: 'personal', label: 'Personal information' },
    { id: 'coordinates', label: 'Coordinates' },
    { id: 'professional', label: 'Professional' },
    { id: 'preferences', label: 'Preferences' },
  ],
  ticket: [
    { id: 'ticket', label: 'Ticket' },
    { id: 'subscription', label: 'Subscription' },
    { id: 'holder', label: 'Holder' },
  ],
  representation: [
    { id: 'date', label: 'Date' },
    { id: 'event', label: 'Event' },
    { id: 'programme', label: 'Programme' },
  ],
  product: [
    { id: 'product', label: 'Product' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'pack', label: 'Pack' },
  ],
  purchase: [
    { id: 'order', label: 'Order' },
    { id: 'payment', label: 'Payment' },
    { id: 'context', label: 'Context' },
  ],
};

/* Keys follow the segmentation data model after FNL mapping (artifact
   "Segmentation data model after FNL mapping"): the column, or the params
   row, that holds the value. Labels are free wording and can differ.
     Contact  entity = customers columns (+ phones, address chain)
              optional = customer_params rows
     Ticket   entity = tickets columns (+ products, events, categories…)
              optional = ticket_params rows
     Representation  entity = representations columns (+ events, seasons,
              facilities, types); optional = representation_params rows
     Product  entity = products columns (+ categories, pricing_formulas,
              type_ofs, product_packs); optional = product_params rows
     Purchase entity = purchases columns; optional = purchase_params rows.
              No amount column: the order amount is derived from its lines. */

let n = 0;
const sec = (id, pos) => ({ id, pos });

const VALUES = {
  civility: ['Mr.', 'Mrs.', 'Mx.'],
  gender: ['Female', 'Male', 'Other', 'Not specified'],
  language: ['French', 'English', 'German', 'Spanish', 'Italian'],
  account_status: ['Active', 'Inactive', 'Blocked'],
  origin: ['SecuTix', 'Weezevent', 'Shopify', 'Manual import'],
  preferred_channel: ['Email', 'SMS', 'Push'],
  preferred_timeslot: ['Weekday evening', 'Weekend afternoon', 'Weekend evening'],
  preferred_transportation: ['Car', 'Public transport', 'Bike', 'On foot'],
  type_of: ['Reserved', 'Sold', 'Refunded', 'Cancelled'],
  subscription_role: ['Anchor', 'Linked ticket'],
  subscription_status: ['Active', 'Expired', 'Canceled'],
  subscription_renewal_status: ['Renewed', 'Not yet renewed', 'Not renewing'],
  subscription_renewal_type: ['Auto-renewal', 'Manual renewal'],
  audience: ['All audiences', 'Family', 'Young audience', 'Adults'],
  order_status: ['Completed', 'Processing', 'Shipped', 'Cancelled', 'Refunded'],
  payment_status: ['Paid', 'Pending', 'Failed', 'Refunded'],
  payment_type: ['Credit card', 'PayPal', 'Gift card', 'Bank transfer'],
  order_period: ['Pre-season', 'Regular season', 'Black Friday'],
  fulfillment_type: ['Digital', 'Physical card'],
};

const FR = {
  email: 'Email', firstname: 'Prénom', lastname: 'Nom', civility: 'Civilité', gender: 'Genre',
  birthdate: 'Date de naissance', language: 'Langue', profession: 'Profession', phone: 'Téléphone',
  street: 'Adresse', zipcode: 'Code postal', city: 'Ville', country: 'Pays', note: 'Note',
  account_status: 'Statut du compte', origin: 'Origine', creation_date: 'Date de création',
  preferred_artists: 'Artistes préférés', preferred_athletes: 'Athlètes préférés', preferred_brands: 'Marques préférées',
  preferred_categories: 'Catégories préférées', preferred_channel: 'Canal préféré', preferred_events: 'Événements préférés',
  preferred_locations: 'Lieux préférés', preferred_music_styles: 'Styles musicaux préférés', preferred_sports: 'Sports préférés',
  preferred_subcategories: 'Sous-catégories préférées', preferred_teams: 'Équipes préférées',
  preferred_timeslot: 'Créneau préféré', preferred_transportation: 'Transport préféré',
  number: 'Numéro de billet', barcode: 'Code-barres', type_of: 'Statut', qty: 'Quantité', amount: 'Prix',
  event: 'Événement', representation_date: 'Date de la séance', category: 'Catégorie', pricing_formula: 'Tarif',
  supplier: 'Point de vente', ticket_access: 'Accès', is_gift: 'Cadeau', beneficiary_customer_id: 'Bénéficiaire',
  subscription_ref: 'Numéro d’abonnement', package_start: 'Début du forfait', package_end: 'Fin du forfait',
  name: 'Représentation', start_date_time: 'Date de début', end_date_time: 'Date de fin', open: 'Ouverte',
  season: 'Saison', venue: 'Lieu', representation_type: 'Type de représentation', event_type: 'Type d’événement',
  max_filling: 'Jauge', expected_filling: 'Remplissage prévu', brand: 'Marque', artists: 'Artistes',
  headliners: 'Têtes d’affiche', music_styles: 'Styles musicaux', audience: 'Public', group: 'Groupe',
  subcategory: 'Sous-catégorie',
  is_full_price: 'Plein tarif', product_type: 'Type de produit', pack: 'Forfait', pack_type: 'Type de forfait',
  representation: 'Représentation', price_ex_tax: 'Prix HT', specification: 'Spécification', title: 'Titre du produit',
  brand_id: 'ID de la marque',
  purchase_date: 'Date de commande', customer_id: 'Acheteur', order_status: 'Statut de la commande',
  order_status_specification: 'Détail du statut', order_updated_at: 'Mise à jour de la commande',
  payment_status: 'Statut du paiement', payment_type: 'Moyen de paiement', fulfillment_type: 'Mode de livraison',
  coupon_title: 'Code promo', order_location: 'Lieu de commande', order_period: 'Période de commande',
};
// Stored value + label, numbered in order — as in DEV.
const opts = (list) => list?.map((label, i) => ({ value: String(i + 1), label }));
const labelsOf = (key, label) => ({ fr: FR[key] ?? '', en: label });

const entity = (key, label, definition, type, section, extra = {}) => ({
  id: `f${++n}`, key, label, definition, type, origin: 'entity', markets: 'all', values: opts(VALUES[key]), labels: labelsOf(key, label),
  activated: true, section, table: true, required: false, brevo: true, ...extra,
});
const custom = (key, label, definition, type, extra = {}) => ({
  id: `f${++n}`, key, label, definition, type, origin: 'custom', markets: 'all', values: opts(VALUES[key]), labels: labelsOf(key, label),
  activated: false, wasActivated: false, section: null, table: false, required: false, brevo: false, ...extra,
});

const SPORTS = ['Sports club'];
const MUSIC = ['Concert venue', 'Festival', 'Producer'];

const CONTACT = [
  // ── Entity fields — customers columns ────────────────────────────────────
  entity('lastname', 'Last name', 'Family name of the contact. Dedup key.', 'string', sec('personal', 1)),
  entity('firstname', 'First name', 'Given name of the contact. Dedup key.', 'string', sec('personal', 2)),
  entity('email', 'Email', 'Main key to recognise the same person across sources.', 'string', sec('personal', 3), { required: true, requiredLocked: true }),
  entity('civility', 'Civility', 'Mr., Mrs. or other.', 'select', sec('personal', 4), { table: false }),
  entity('gender', 'Gender', 'Gender as declared by the contact.', 'select', null, { table: false }),
  entity('birthdate', 'Birthdate', 'Date of birth — used to compute the age.', 'date', sec('personal', 5), { table: false }),
  entity('language', 'Language', 'Preferred language for communications.', 'select', null, { table: false }),
  entity('profession', 'Profession', 'Job or occupation of the contact.', 'string', sec('professional', 1), { table: false }),
  entity('note', 'Note', 'Free-text note on the contact.', 'text', null, { table: false, brevo: false }),
  entity('phone', 'Phone', 'Phone numbers of the contact, one per row (phones.value).', 'phone', sec('coordinates', 1)),
  entity('street', 'Address', 'Start of the address chain (customers.street_id).', 'text', sec('coordinates', 2), { table: false, brevo: false }),
  entity('zipcode', 'Postal code', 'Postal code, through the address chain.', 'string', sec('coordinates', 3), { table: false }),
  entity('city', 'City', 'City, through the address chain.', 'string', sec('coordinates', 4)),
  entity('country', 'Country', 'Country, through the address chain.', 'country', sec('coordinates', 5)),

  // ── Market fields — customer_params, offered to some markets ────────────
  custom('preferred_teams', 'Favorite teams', 'Target supporters of a given team. No computed fallback.', 'string', { markets: SPORTS }),
  custom('preferred_athletes', 'Favorite athletes', 'Personalise communications around the athletes a fan follows.', 'string', { markets: SPORTS }),
  custom('preferred_sports', 'Favorite sports', 'Cross-sell other sports to fans who declared an interest.', 'string', { markets: SPORTS }),
  custom('preferred_artists', 'Favorite artists', 'Artists the fan declared they like. Fallback: artists of the events they booked.', 'string', { markets: MUSIC }),
  custom('preferred_music_styles', 'Favorite music styles', 'Recommend concerts matching a fan’s styles. Fallback: styles of the events they booked.', 'string', { markets: MUSIC }),

  // ── Optional fields, all markets — customer_params ───────────────────────
  custom('account_status', 'Account status', 'Status of the contact’s account in the source.', 'select',
    { activated: true, wasActivated: true, section: sec('personal', 6), table: true, brevo: true }),
  custom('origin', 'Origin', 'Connector the contact comes from — one row per connector.', 'select', { table: true }),
  custom('creation_date', 'Created on', 'When the account was created in the source: the real start of the relationship.', 'date'),
  custom('preferred_categories', 'Favorite categories', 'Preferred event category (concert, match, show). Fallback: customer_stats_orgas.', 'string', { section: sec('preferences', 1) }),
  custom('preferred_subcategories', 'Favorite subcategories', 'Below category level, e.g. jazz within concerts.', 'string'),
  custom('preferred_events', 'Favorite events', 'Events the fan declared an interest in. Fallback: events they booked most.', 'string'),
  custom('preferred_locations', 'Favorite venues', 'Venues or cities the fan prefers. Fallback: venues of the events they booked.', 'string'),
  custom('preferred_brands', 'Favorite brands', 'Brand affinity, for merch or partner offers.', 'string'),
  custom('preferred_channel', 'Preferred channel', 'How the contact wants to be reached (email, SMS, push).', 'select', { section: sec('preferences', 2) }),
  custom('preferred_timeslot', 'Preferred timeslot', 'Time of day or week the fan prefers to come.', 'select'),
  custom('preferred_transportation', 'Preferred transport', 'To send the right access info and size mobility offers.', 'select'),
];

const TICKET = [
  // ── Entity fields — tickets columns, and what a line reaches through products
  entity('barcode', 'Barcode', 'Unique code scanned at the entrance — upsert key for lines.', 'string', sec('ticket', 1), { required: true, requiredLocked: true, brevo: false }),
  entity('number', 'Ticket number', 'Source line reference, not the AX id. Re-imports match on it.', 'string', sec('ticket', 2), { brevo: false }),
  entity('type_of', 'Status', 'Reserved, sold, refunded or canceled — source statuses folded at import.', 'select', sec('ticket', 3), { brevo: false }),
  entity('event', 'Event', 'Event of the line, through products.representation_id.', 'Event', sec('ticket', 4), { required: true, brevo: false }),
  entity('representation_date', 'Session date', 'Date of the representation.', 'datetime', sec('ticket', 5), { brevo: false }),
  entity('category', 'Section', 'Seat zone or product category (categories.name).', 'string', sec('ticket', 6), { brevo: false }),
  entity('pricing_formula', 'Tariff', 'Tariff name (pricing_formulas.name).', 'string', sec('ticket', 7), { brevo: false }),
  entity('amount', 'Price', 'Unit price, tax included (products.amount).', 'float', sec('ticket', 8), { brevo: false }),
  entity('qty', 'Quantity', 'Quantity of the line. Amount is price times quantity.', 'integer', null, { table: false, brevo: false }),
  entity('supplier', 'Point of sale', 'Sales channel of the line (tickets.supplier_id).', 'string', null, { brevo: false }),

  // ── Optional fields, all markets — ticket_params ─────────────────────────
  custom('beneficiary_customer_id', 'Beneficiary', 'Contact who uses the line, when not the buyer.', 'Contact',
    { activated: true, wasActivated: true, section: sec('holder', 1), table: true }),
  custom('ticket_access', 'Access', 'Entrance or access printed on the ticket.', 'string', { activated: false, wasActivated: true, section: sec('ticket', 9) }),
  custom('is_gift', 'Gift', 'Bought as a gift for someone else.', 'boolean', { activated: true, wasActivated: true }),
  custom('subscription_role', 'Subscription role', 'Anchor is the membership itself; anchors are excluded from ticket counts.', 'select'),
  custom('subscription_ref', 'Subscription number', 'One season’s membership number, shared by the anchor and its linked tickets.', 'string', { section: sec('subscription', 1) }),
  custom('subscription_id', 'Subscriber ID', 'The subscriber or seat across seasons — kept at each renewal.', 'string'),
  custom('package_start', 'Package start', 'On the anchor, else the season start.', 'date', { section: sec('subscription', 2) }),
  custom('package_end', 'Package end', 'On the anchor, else the next season start.', 'date', { section: sec('subscription', 3) }),
  custom('subscription_status', 'Subscription status', 'Status given by the source.', 'select'),
  custom('subscription_renewal_status', 'Renewal status', 'Who has renewed, who has not yet.', 'select'),
  custom('subscription_renewal_type', 'Renewal type', 'Auto-renewal or manual renewal — drives the reminders.', 'select'),
  custom('subscription_plan', 'Plan', 'Raw plan or block code, as written in the source.', 'string'),
];

const REPRESENTATION = [
  // ── Entity fields — representations columns, and the event it belongs to ─
  entity('name', 'Representation', 'Label of the date as users see it.', 'string', sec('date', 1), { required: true, requiredLocked: true, brevo: false }),
  entity('start_date_time', 'Start date', 'Start of the representation — drives the day part.', 'datetime', sec('date', 2), { required: true, brevo: false }),
  entity('end_date_time', 'End date', 'End of the representation.', 'datetime', sec('date', 3), { brevo: false }),
  entity('event', 'Event', 'The show or activity this date belongs to (representations.event_id).', 'Event', sec('event', 1), { required: true, brevo: false }),
  entity('season', 'Season', 'Season of the event (seasons.name). A season ends when the next one starts.', 'string', sec('event', 2), { brevo: false }),
  entity('venue', 'Venue', 'Where it takes place (facilities.name).', 'string', sec('event', 3), { brevo: false }),
  entity('event_type', 'Event type', 'Type of the event (event_types.name).', 'string', null, { table: false, brevo: false }),
  entity('representation_type', 'Representation type', 'Type of the date (representation_types.name).', 'string', null, { table: false, brevo: false }),
  entity('serial', 'Serial', 'Source reference of the representation.', 'string', null, { table: false, brevo: false }),
  entity('open', 'Open', 'Open for sale or registration — mapping to confirm.', 'boolean', null, { brevo: false }),
  entity('max_filling', 'Capacity', 'Maximum filling of the date.', 'integer', null, { brevo: false }),
  entity('expected_filling', 'Expected filling', 'Filling expected for the date.', 'integer', null, { table: false, brevo: false }),

  // ── Market fields — representation_params, music markets ────────────────
  custom('artists', 'Artists', 'Artists of the representation — multi-valued.', 'string', { markets: MUSIC }),
  custom('headliners', 'Headliners', 'Headliners of the representation — multi-valued.', 'string', { markets: MUSIC }),
  custom('music_styles', 'Music styles', 'Music styles of the representation — multi-valued.', 'string', { markets: MUSIC }),

  // ── Optional fields, all markets — representation_params ────────────────
  custom('brand', 'Brand', 'Brand of the event or activity.', 'string', { activated: true, wasActivated: true, section: sec('programme', 1), table: true }),
  custom('audience', 'Audience', 'Who the representation is for.', 'select', { section: sec('programme', 2) }),
  custom('group', 'Event group', 'Group the event or activity belongs to.', 'string'),
  custom('category', 'Category', 'Category of the activity — added with the Registrations FNL.', 'string'),
  custom('subcategory', 'Subcategory', 'Below category level.', 'string'),
];

const PRODUCT = [
  // ── Entity fields — products columns, and the tables a product points to ─
  entity('representation', 'Representation', 'Date and event the product is for (products.representation_id).', 'Event', sec('product', 2), { required: true, brevo: false }),
  entity('category', 'Category', 'Seat zone or product category (categories.name).', 'string', sec('product', 3), { brevo: false }),
  entity('product_type', 'Product type', 'Classification of the category (type_ofs.name, through type_of_categories).', 'string', sec('product', 4), { brevo: false }),
  entity('pricing_formula', 'Tariff', 'Tariff name (pricing_formulas.name).', 'string', sec('pricing', 1), { brevo: false }),
  entity('amount', 'Price', 'Unit price, tax included (products.amount) — written by the FNL import.', 'float', sec('pricing', 2), { required: true, requiredLocked: true, brevo: false }),
  entity('is_full_price', 'Full price', 'The product is sold at full price.', 'boolean', null, { table: false, brevo: false }),
  entity('pack', 'Pack', 'Pack or membership offer (product_packs.name).', 'string', sec('pack', 1), { brevo: false }),
  entity('pack_type', 'Pack type', 'Type of the pack (product_packs.type_of).', 'string', null, { table: false, brevo: false }),

  // ── Optional fields, all markets — product_params ───────────────────────
  custom('title', 'Product title', 'Name of the product — e-commerce; Ticketing reads the tariff name today.', 'string', { activated: true, wasActivated: true, section: sec('product', 1), table: true }),
  custom('price_ex_tax', 'Price excl. tax', 'Unit price, tax excluded.', 'float', { activated: true, wasActivated: true, section: sec('pricing', 3), table: true }),
  custom('specification', 'Specification', 'Detail of the product or activity.', 'string'),
  custom('brand', 'Brand', 'Brand of the product — e-commerce and subscriptions.', 'string', { activated: true, wasActivated: true, section: sec('product', 5) }),
  custom('brand_id', 'Brand ID', 'Source id of the brand, to link offers of the same brand.', 'string'),
  custom('subcategory', 'Subcategory', 'Finer than the category — a block, a zone or an add-on.', 'string'),
];

const PURCHASE = [
  // ── Entity fields — purchases columns ─────────────────────────────────────
  entity('number', 'Order number', 'Source order reference, not the AX id. Re-imports match on it.', 'string', sec('order', 1), { required: true, requiredLocked: true, brevo: false }),
  entity('purchase_date', 'Order date', 'Drives every first, last and period filter — the event date never does.', 'datetime', sec('order', 2), { required: true, brevo: false }),
  entity('customer_id', 'Buyer', 'The contact who placed the order. The user of a line is its beneficiary.', 'Contact', sec('order', 3), { required: true, brevo: false }),

  // ── Optional fields, all markets — purchase_params ──────────────────────
  custom('order_status', 'Order status', 'Status of the order in the source.', 'select', { activated: true, wasActivated: true, section: sec('order', 4), table: true }),
  custom('payment_status', 'Payment status', 'Money received or not — independent of the order status.', 'select', { activated: true, wasActivated: true, section: sec('payment', 1), table: true }),
  custom('payment_type', 'Payment type', 'How the order was paid.', 'select', { activated: true, wasActivated: true, section: sec('payment', 2) }),
  custom('coupon_title', 'Coupon', 'Coupon or promo code used on the order.', 'string', { activated: true, wasActivated: true, section: sec('payment', 3) }),
  custom('origin', 'Connector', 'Source system of the order. Its lines inherit it.', 'select', {
    activated: true, wasActivated: true, section: sec('context', 1),
    values: opts(['Shopify', 'WooCommerce', 'Magento', 'SecuTix', 'Weezevent']),
  }),
  custom('order_location', 'Order location', 'Where the order was placed.', 'string', { activated: true, wasActivated: true }),
  custom('order_period', 'Order period', 'Sales period of the order (pre-season, Black Friday…).', 'select', { activated: true, wasActivated: true }),
  custom('fulfillment_type', 'Delivery', 'Digital or physical card — shared by the order’s lines.', 'select'),
  custom('order_status_specification', 'Order status detail', 'Detail of the order status (partially refunded, size exchange…).', 'string', { activated: true, wasActivated: true }),
  custom('order_updated_at', 'Order updated on', 'When the source last changed the order.', 'datetime', { activated: true, wasActivated: true }),
];

/* ── Filter groups ────────────────────────────────────────────────────────────
   The entities of the data object a field belongs to — its group. A field can
   be in several, across every tab, and a tenant applying a group switches all
   its fields on, on every tab. Membership below comes from the data model's
   per-field usage (artifact "Segmentation data model after FNL mapping");
   its "All purchases" object is a segmentation category, not a group. */
export const SEG_OBJECTS = [
  { id: 'T', name: 'Ticketing', unit: 'tickets or distinct events' },
  { id: 'E', name: 'Merchandising', unit: 'order lines or orders' },
  { id: 'S', name: 'Subscription', unit: 'memberships (anchor tickets)' },
  { id: 'R', name: 'Registration', unit: 'registrations or distinct activities' },
  // Contacts is not a group for now — its usage stays in USED_BY for the engine categories.
];

const USED_BY = {
  contact: {
    lastname: 'C', firstname: 'C', email: 'C', gender: 'C', birthdate: 'C', language: 'C', street: 'C',
    zipcode: 'CR', city: 'CR', country: 'CR',
    account_status: 'C', origin: 'C', creation_date: 'C', preferred_teams: 'C', preferred_athletes: 'C',
    preferred_sports: 'C', preferred_artists: 'C', preferred_music_styles: 'C', preferred_categories: 'C',
    preferred_subcategories: 'C', preferred_events: 'C', preferred_locations: 'C', preferred_brands: 'C',
    preferred_channel: 'C', preferred_timeslot: 'C', preferred_transportation: 'C',
  },
  ticket: {
    number: 'TERS', type_of: 'TERS', event: 'CTR', representation_date: 'CTR', category: 'TES', pricing_formula: 'T',
    amount: 'PTERS', qty: 'PE', supplier: 'PS',
    beneficiary_customer_id: 'TERS', ticket_access: 'T', is_gift: 'ES', subscription_role: 'TS', subscription_ref: 'TRS',
    subscription_id: 'S', package_start: 'TRS', package_end: 'TRS', subscription_status: 'S',
    subscription_renewal_status: 'S', subscription_renewal_type: 'S', subscription_plan: 'S',
  },
  representation: {
    name: 'T', start_date_time: 'CTR', end_date_time: 'TR', event: 'CTR', season: 'TRS', venue: 'CTR', event_type: 'R', open: 'R',
    brand: 'CTR', artists: 'CT', headliners: 'T', music_styles: 'CT', audience: 'T', group: 'TR', category: 'R', subcategory: 'CTR',
  },
  product: {
    title: 'ET', representation: 'TERS', category: 'TES', product_type: 'TER', pricing_formula: 'T', amount: 'PTERS',
    pack: 'TRS', pack_type: 'TRS', price_ex_tax: 'TERS', specification: 'TR', brand: 'ES', brand_id: 'S', subcategory: 'S',
  },
  purchase: {
    number: 'T', purchase_date: 'PTERS', customer_id: 'PTERS',
    origin: 'P', order_status: 'P', payment_status: 'PS', payment_type: 'P', coupon_title: 'P', order_location: 'P',
    order_period: 'P', fulfillment_type: 'S', order_status_specification: 'ES', order_updated_at: 'ES',
  },
};
const usage = (tab, f) => [...(USED_BY[tab][f.key] ?? '')];
const withObjects = (tab, list) => list.map((f) => ({
  ...f, objects: SEG_OBJECTS.map((o) => o.id).filter((id) => usage(tab, f).includes(id)),
}));
/* Segmentation Engine categories — where a field is displayed as a filter in
   the segmentation engine (its objects, DATA_OBJECTS ids and labels). */
export const FILTER_CATEGORIES = [
  { id: 'consumptions', label: 'All purchases' },
  { id: 'contact', label: 'Contacts' },
  { id: 'ticket', label: 'Ticketing' },
  { id: 'order', label: 'E-commerce' },
  { id: 'registration', label: 'Registrations' },
  { id: 'subscription', label: 'Subscription' },
];
const CATEGORY_OF = { P: 'consumptions', C: 'contact', T: 'ticket', E: 'order', R: 'registration', S: 'subscription' };
// Mapped only, never offered as a filter by usage (data model) — E-commerce lists them on purpose.
const NOT_A_FILTER = ['order_status_specification', 'order_updated_at'];
/* E-commerce filters, as the data model lists them (Filters by category ›
   E-commerce, plus the order conditions it shares with All purchases), with
   the name users see. E-commerce is seeded from this list, not from usage. */
const ECOMMERCE_FILTERS = {
  ticket: { type_of: 'Status', is_gift: 'Is gift', supplier: 'Point of sale' },
  product: {
    title: 'Product title', brand: 'Brand', category: 'Category', product_type: 'Product type',
    amount: 'Price', price_ex_tax: 'Price excl. tax',
  },
  purchase: {
    order_status_specification: 'Status detail', purchase_date: 'Order date', order_status: 'Order status', payment_status: 'Payment status',
    payment_type: 'Payment type', coupon_title: 'Coupon', order_location: 'Order location',
    order_period: 'Order period', origin: 'Connector',
  },
};
// Not Contact: the old table flag seeds Purchase history; no section, no table.
// Filters start in the categories of the objects that use the field, Contacts aside.
const asHistory = (tab, list) => list.map((f) => ({
  ...f, history: !!f.table, section: null, table: false, tablePos: null,
  filters: {
    ...Object.fromEntries(FILTER_CATEGORIES.map((c) => c.id)
      .filter((id) => id !== 'order' && !NOT_A_FILTER.includes(f.key)
        && usage(tab, f).some((o) => o !== 'C' && CATEGORY_OF[o] === id))
      .map((id) => [id, f.label])),
    ...(ECOMMERCE_FILTERS[tab]?.[f.key] ? { order: ECOMMERCE_FILTERS[tab][f.key] } : {}),
  },
}));
export const hasHistory = (obj) => obj !== 'contact';

export const SEED_FIELDS = {
  contact: compactTable(withObjects('contact', CONTACT)),
  ticket: asHistory('ticket', withObjects('ticket', TICKET)),
  representation: asHistory('representation', withObjects('representation', REPRESENTATION)),
  product: asHistory('product', withObjects('product', PRODUCT)),
  purchase: asHistory('purchase', withObjects('purchase', PURCHASE)),
};

/* The referential as last saved — what the segmentation engine reads. The
   admin publishes it on Save; it lives for the session (no backend). */
let published = SEED_FIELDS;
export const publishedFields = () => published;
export const publishFields = (fields) => { published = fields; };

// The filters a category offers this tenant: fields Public mapped to it, in the
// tenant's market and switched on, under the name the tenant gave them there.
export const referentialFilters = (category) => Object.entries(published).flatMap(([tab, list]) => list
  .filter((f) => f.filters?.[category] && inTenantMarket(f) && (isLocked(f) || f.activated))
  .map((f) => ({ tab, key: f.key, name: f.filters[category], type: f.type, values: f.values })));

export const marketsLabel = (m, f) => (f?.submarket ? f.submarket : (m === 'all' ? 'All markets' : m.length <= 1 ? m[0] : `${m.length} markets`));
