/**
 * Connect — mock data for the Import wizard, customer view of ArenaSync
 * (source: ArenaSync_Mockup_v12.html, page-import, persona "Customer", V3).
 * The customer is logged into ONE tenant: the club.
 */
export const TENANT = 'Stade Toulousain';
export const SESSION_ID = 'imp_2hX9k0LP';
export const CURRENT_VERSION = 'V3';
const ORDER = ['V1', 'V2', 'V3', 'V4', 'V5', 'Vx'];
export const isAvailable = (minVersion) => ORDER.indexOf(minVersion) <= ORDER.indexOf(CURRENT_VERSION);

export const STEPS = ['Provider', 'Credentials', 'Scrape & datafit', 'Review & import'];

// auth drives which credential inputs step 2 shows
export const PROVIDERS = [
  { key: 'vivenu',      name: 'Vivenu',               cat: 'Ticketing · REST API',        auth: ['apiKey'],                      minVersion: 'V1', hint: 'Vivenu only requires an API key. Find it in Settings → Developers → API Keys.' },
  { key: 'weezevent',   name: 'Weezevent',            cat: 'Ticketing · REST API',        auth: ['apiKey', 'login', 'password'], minVersion: 'V1', hint: 'Weezevent requires API key + your account login. The login is used for organizer-scoped queries.' },
  { key: 'smeetz',      name: 'Smeetz',               cat: 'Ticketing · REST API',        auth: ['apiKey'],                      minVersion: 'V1', hint: 'Smeetz only requires an API key. Generate one from Settings → API Access in your dashboard.' },
  { key: 'secutix',     name: 'SecuTix',              cat: 'Ticketing · REST API',        auth: ['apiKey', 'login', 'password'], minVersion: 'V2', hint: 'SecuTix uses OAuth — provide client credentials and the organization login.' },
  { key: 'seetickets',  name: 'SeeTickets',           cat: 'Ticketing · REST API',        auth: ['apiKey', 'login', 'password'], minVersion: 'V2', hint: 'Provide your SeeTickets API key + the organizer ID (login field).' },
  { key: 'sftp',        name: 'sFTP — Bookings drop', cat: 'sFTP · File polling',         auth: ['login', 'password'],           minVersion: 'V3', logo: '/logos/sftp.svg', hint: 'No API key needed — we poll your sFTP server for CSV/XLSX files matching the configured pattern.' },
  { key: 'shopify',     name: 'Shopify',              cat: 'E-commerce · REST + Webhook', auth: ['apiKey'],                      minVersion: 'V3', hint: 'Generate an Admin API access token from your Shopify store admin → Apps → Develop apps.' },
  { key: 'eventbrite',  name: 'Eventbrite',           cat: 'Ticketing · REST API',        auth: ['apiKey'],                      minVersion: 'V3', hint: 'Use a Private Token from your Eventbrite account → Settings → Developer.' },
  { key: 'walletcrew',  name: 'The Wallet Crew',      cat: 'Wallet · In & out',          auth: ['apiKey'],                      minVersion: 'V3', logo: '/logos/destinations/wallet.png', hint: 'Brings “Pass installed / uninstalled” back onto each ticket. Push notifications to pass holders are sent from Destinations — same connector.' },
  { key: 'yurplan',     name: 'YurPlan',              cat: 'Ticketing · REST API',        auth: ['apiKey'],                      minVersion: 'V4', hint: 'YurPlan API key — generate from your YurPlan organizer dashboard → Settings → Developers.' },
  { key: 'placeminute', name: 'Placeminute',          cat: 'Ticketing · REST API',        auth: ['apiKey', 'login'],             minVersion: 'V4', hint: 'Placeminute requires both a Client ID (login) and API token. Contact your Placeminute account manager.' },
];

export const SCOPES = [
  { key: 'contacts', label: 'Contacts', desc: 'customer records (email, name, consent)',     total: 8402,  window: [5, 28] },
  { key: 'orders',   label: 'Orders',   desc: 'transactions (amount, items, purchase date)', total: 12847, window: [10, 40] },
  { key: 'tickets',  label: 'Tickets',  desc: 'issued tickets with seat, format, status',    total: 27200, window: [20, 75] },
  { key: 'events',   label: 'Events',   desc: 'calendar of events with venues & categories', total: 41,    window: [80, 95] },
];

export const DATE_RANGES = [
  { id: 'today',        label: 'Today' },
  { id: 'last5',        label: 'Last 5 days' },
  { id: 'lastMonth',    label: 'Last 31 days' },
  { id: 'currentMonth', label: 'Current month' },
  { id: 'custom',       label: 'Custom range…' },
];

export const SCHEDULES = [
  { value: 'once',   label: 'One-off run (no schedule)' },
  { value: 'daily',  label: 'Daily — 02:00 UTC' },
  { value: 'hourly', label: 'Hourly' },
  { value: 'weekly', label: 'Weekly — Monday 03:00 UTC' },
];
export const PROFILES = [
  { value: 'sport',   label: 'Sport ticketing standard' },
  { value: 'culture', label: 'Culture (museums, opera, festivals)' },
  { value: 'live',    label: 'Live entertainment' },
];
export const ON_FAILURE = [
  { value: 'retry',  label: 'Auto-retry failed stage (3 attempts)' },
  { value: 'notify', label: 'Notify operator, no retry' },
];

// Live progress message by % (step 3)
export const progressMessage = (pct, provider) =>
  pct < 10 ? `Connecting to ${provider}…`
  : pct < 35 ? 'Scraping contacts & orders (page-by-page)…'
  : pct < 60 ? 'Scraping tickets (largest scope)…'
  : pct < 80 ? 'Datafit — mapping to canonical model (Contact / Order / Ticket / Event)…'
  : pct < 100 ? 'Computing preliminary quality score…'
  : 'Done — preview ready.';

export const PREVIEW_COLUMNS = ['contact.email', 'contact.first_name', 'order.order_id', 'order.amount', 'order.event_id', 'order.purchased_at'];
export const PREVIEW_ROWS = [
  ['marie.deroche@gmail.com', 'Marie',   'ST-291847', '82.00 €',  'evt_top14_st_vs_rct',     '2025-05-12 14:22'],
  ['thomas.l@orange.fr',      'Thomas',  'ST-291902', '156.00 €', 'evt_top14_st_vs_rct',     '2025-05-12 16:01'],
  ['j.bernard@outlook.fr',    'Julie',   'ST-292105', '42.00 €',  'evt_champions_st_vs_lei', '2025-05-13 09:47'],
  [null,                      'Antoine', 'ST-292206', '196.00 €', 'evt_top14_st_vs_rct',     '2025-05-13 11:33'],
  ['laura.martin@yahoo.fr',   'Laura',   'ST-292310', '82.00 €',  'evt_top14_st_vs_ubb',     '2025-05-14 18:50'],
];
