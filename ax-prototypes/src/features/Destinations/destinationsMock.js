/**
 * Destinations — fixtures (spec SPEC_Destinations_prototype §6).
 * Destinations is the mirror of Connect: Connect PULLS data into Arenametrix,
 * Destinations PUSHES audiences, events and messages OUT to the client's tools.
 * Everything here is mock data; the store (destinationsStore.js) copies it into
 * local state so actions (new sync, push, pause) update the screens until reload.
 */
import contactsData from '../../../contacts.json';

export const NOW = new Date('2026-12-09T10:00:00');
const DAY = 86400000;
const iso = (d) => new Date(d).toISOString();
const daysAgo = (n, h = 2) => iso(NOW.getTime() - n * DAY - h * 3600000);

export const CLUB = 'Racing 92';

export const SYNC_TYPES = {
  audience: { label: 'Audience', tone: 'primary', desc: 'Keep a list of contacts up to date in the tool, from a segment.' },
  event:    { label: 'Events',   tone: 'accent',  desc: 'Send what fans do (purchases, scans, passes) as it happens.' },
  message:  { label: 'Message',  tone: 'success', desc: 'Send a push or an SMS to a segment, now or later.' },
};

export const FREQUENCIES = {
  realtime: 'Real time',
  hourly:   'Hourly',
  daily:    'Daily — 02:00',
  one_shot: 'One-shot',
};

export const DEST_STATUS = {
  connected:       { label: 'Connected',       badge: 'success' },
  needs_attention: { label: 'Needs attention', badge: 'warning' },
  error:           { label: 'Error',           badge: 'error' },
  paused:          { label: 'Paused',          badge: 'inactive' },
};

export const CONSENT_LABEL = { email: 'email', sms: 'SMS', push: 'wallet notifications' };

// ── Destinations ────────────────────────────────────────────────────────────
export const DESTINATIONS = [
  {
    id: 'brevo', name: 'Brevo', category: 'Emailing', logo: '/logos/destinations/brevo.png',
    status: 'connected', direction: 'outbound', providerAccount: `Brevo – ${CLUB} marketing`,
    supportedSyncTypes: ['audience', 'event'], consentChannel: 'email',
    fieldMapping: [
      { ax: 'Email', target: 'EMAIL' },
      { ax: 'First name', target: 'FIRSTNAME' },
      { ax: 'Last name', target: 'LASTNAME' },
      { ax: 'Phone', target: 'SMS' },
      { ax: 'Season ticket holder', target: 'IS_SEASON_HOLDER' },
      { ax: 'Last purchase date', target: 'LAST_PURCHASE' },
    ],
  },
  {
    id: 'wallet', name: 'Wallet', category: 'Wallet', logo: '/logos/destinations/wallet.png',
    status: 'connected', direction: 'two_way', providerAccount: `The Wallet Crew – ${CLUB}`,
    supportedSyncTypes: ['message', 'audience'], consentChannel: 'push',
    fieldMapping: [
      { ax: 'Ticket ID', target: 'pass serial', note: 'Key = customer_key + ticket_id — to confirm with the provider' },
      { ax: 'Customer key', target: 'holder id' },
      { ax: 'First name', target: 'holder first name' },
      { ax: 'Event name', target: 'pass title' },
      { ax: 'Seat', target: 'pass seat' },
      { ax: 'Event date', target: 'relevant date' },
    ],
  },
  {
    id: 'raange', name: 'Raange SMS', category: 'SMS', logo: null,
    status: 'needs_attention', direction: 'outbound', providerAccount: `Raange – ${CLUB}`,
    supportedSyncTypes: ['message'], consentChannel: 'sms',
    attention: '128 phone numbers were invalid on the last send. Check the phone number format in Connect.',
    fieldMapping: [
      { ax: 'Phone', target: 'msisdn', note: 'International format (+33…)' },
      { ax: 'First name', target: 'firstname' },
      { ax: 'Ticket ID', target: 'ref' },
    ],
  },
  // Available — not configured yet
  { id: 'meta', name: 'Meta Ads', category: 'Ads', logo: '/logos/destinations/meta.png', status: 'available', direction: 'outbound',
    supportedSyncTypes: ['audience'], consentChannel: 'email', fieldMapping: [{ ax: 'Email', target: 'EMAIL (hashed)' }, { ax: 'Phone', target: 'PHONE (hashed)' }],
    blurb: 'Target your segments with custom audiences on Facebook and Instagram.' },
  { id: 'googleads', name: 'Google Ads', category: 'Ads', logo: '/logos/destinations/googleads.png', status: 'available', direction: 'outbound',
    supportedSyncTypes: ['audience'], consentChannel: 'email', fieldMapping: [{ ax: 'Email', target: 'Customer Match email' }],
    blurb: 'Reach your fans on Search and YouTube with Customer Match lists.' },
  { id: 'webhook', name: 'Webhook', category: 'Webhook', logo: null, status: 'available', direction: 'outbound',
    supportedSyncTypes: ['event'], fieldMapping: [{ ax: 'All event fields', target: 'JSON body' }],
    blurb: 'Send events to any tool that accepts a URL.' },
  { id: 'sfmc', name: 'Salesforce Marketing Cloud', category: 'Emailing', logo: null, status: 'available', direction: 'outbound',
    supportedSyncTypes: ['audience', 'event'], comingSoon: true, fieldMapping: [],
    blurb: 'Sync segments as Data Extensions.' },
];

// ── Segments the wizard and the composer can pick ───────────────────────────
// count = contacts matching · noConsent = share without the channel's consent
export const SEGMENTS = [
  { id: 'seg-holders-nopass', name: 'Season ticket holders – pass not installed', count: 3412, noConsent: 0.127 },
  { id: 'seg-pass-installed', name: 'Pass installed = yes · next home match', count: 1845, noConsent: 0.116 },
  { id: 'seg-newsletter', name: 'Newsletter subscribers', count: 12480, noConsent: 0.04 },
  { id: 'seg-lapsed', name: 'Lapsed buyers 2025', count: 4120, noConsent: 0.21 },
  { id: 'seg-5050', name: '50/50 lottery – matchday buyers', count: 2214, noConsent: 0.09 },
  { id: 'seg-vip', name: 'VIP & hospitality', count: 640, noConsent: 0.05 },
];

export const EVENT_TYPES = [
  { id: 'ticket_purchase', label: 'Ticket purchase', perDay: 410 },
  { id: 'ticket_scan', label: 'Ticket scan at the gate', perDay: 520 },
  { id: 'pass_installed', label: 'Wallet pass installed', perDay: 260 },
  { id: 'order_placed', label: 'Shop order placed', perDay: 95 },
  { id: 'form_submitted', label: 'Form submitted', perDay: 40 },
];

// Fields a mapping row can point to, per destination (wizard step 3)
export const AX_FIELDS = ['Email', 'First name', 'Last name', 'Phone', 'Customer key', 'Ticket ID', 'Event name', 'Event date', 'Seat',
  'Season ticket holder', 'Last purchase date', 'Postal code'];

// ── Syncs ───────────────────────────────────────────────────────────────────
export const SYNCS = [
  { id: 's1', destinationId: 'brevo', name: 'Newsletter subscribers', type: 'audience',
    source: { kind: 'segment', segmentId: 'seg-newsletter', segmentName: 'Newsletter subscribers' }, frequency: 'daily', status: 'active', base: 12480 },
  { id: 's2', destinationId: 'brevo', name: 'Ticket purchases', type: 'event',
    source: { kind: 'events', eventTypes: ['ticket_purchase'] }, frequency: 'realtime', status: 'active', base: 410 },
  { id: 's3', destinationId: 'brevo', name: 'Lapsed buyers 2025', type: 'audience',
    source: { kind: 'segment', segmentId: 'seg-lapsed', segmentName: 'Lapsed buyers 2025' }, frequency: 'one_shot', status: 'active', base: 4120 },
  { id: 's4', destinationId: 'wallet', name: 'Matchday reminder push', type: 'message',
    source: { kind: 'segment', segmentId: 'seg-pass-installed', segmentName: 'Pass installed = yes · next home match' }, frequency: 'one_shot', status: 'active', base: 1845 },
  { id: 's5', destinationId: 'wallet', name: 'Season ticket holders – pass not installed', type: 'audience',
    source: { kind: 'segment', segmentId: 'seg-holders-nopass', segmentName: 'Season ticket holders – pass not installed' }, frequency: 'daily', status: 'active', base: 3412 },
  { id: 's6', destinationId: 'raange', name: '50/50 lottery – matchday buyers', type: 'message',
    source: { kind: 'segment', segmentId: 'seg-5050', segmentName: '50/50 lottery – matchday buyers' }, frequency: 'one_shot', status: 'active', base: 2214 },
];

// ── 30 days of runs ─────────────────────────────────────────────────────────
const jitter = (seed, spread) => ((seed * 9301 + 49297) % 233280) / 233280 * spread - spread / 2;
const MATCHDAYS = [27, 20, 13, 6]; // days ago — home games

function buildRuns() {
  const runs = [];
  let n = 1;
  const push = (sync, day, sent, extra = {}) => runs.push({
    id: `r${n++}`, syncId: sync.id, destinationId: sync.destinationId, startedAt: daysAgo(day, extra.hour ?? 2),
    status: 'success', sent, skipped: 0, ...extra,
  });
  SYNCS.forEach((s, si) => {
    if (s.frequency === 'daily') {
      for (let d = 29; d >= 0; d--) push(s, d, Math.round(s.base * (1 + jitter(d + si * 31, 0.02)) * (1 - 0.0004 * d)), { skipped: Math.round(s.base * 0.06) });
    } else if (s.frequency === 'realtime') {
      for (let d = 29; d >= 0; d--) push(s, d, Math.round(s.base * (MATCHDAYS.includes(d + 1) ? 2.4 : 1) * (1 + jitter(d + 7, 0.4))), { hour: 0 });
    } else if (s.type === 'message') {
      MATCHDAYS.forEach((d) => push(s, d + 1, Math.round(s.base * (1 + jitter(d, 0.1))), { skipped: Math.round(s.base * 0.1), hour: 6 }));
    } else {
      push(s, 18, s.base - 865, { skipped: 865 });
    }
  });
  // The incidents the spec asks for: 1 failed, 2 partial
  const byDay = (syncId, day) => runs.filter((x) => x.syncId === syncId)
    .find((x) => Math.round((NOW - new Date(x.startedAt)) / DAY) === day);
  Object.assign(byDay('s1', 11) || {}, { status: 'failed', sent: 0, skipped: 0, error: 'Brevo did not answer (timeout after 3 retries). The next daily run caught up automatically.' });
  Object.assign(byDay('s5', 4) || {}, { status: 'partial', skipped: 214, error: '214 contacts skipped: no consent for this channel.' });
  Object.assign(byDay('s6', 7) || {}, { status: 'partial', sent: 2214 - 128 - 199, skipped: 128 + 199, error: '128 numbers invalid (wrong format). 199 contacts skipped: no SMS consent.' });
  return runs.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}
export const RUNS = buildRuns();

// ── Wallet inbound (pass installed / uninstalled) ───────────────────────────
const FANS = (Array.isArray(contactsData) ? contactsData : []).map((c) => ({
  id: c.id, name: `${c.identity?.firstName ?? ''} ${c.identity?.lastName ?? ''}`.trim(),
}));
const GAMES = [`${CLUB} v Stade Toulousain`, `${CLUB} v Stade Rochelais`, `${CLUB} v Union Bordeaux-Bègles`, `${CLUB} v RC Toulon`];
export const WALLET_INBOUND = Array.from({ length: 40 }, (_, i) => {
  const fan = FANS[(i * 7) % FANS.length] ?? { id: 'travis-dorsey', name: 'Travis Dorsey' };
  const uninstalled = i % 9 === 4;
  return {
    id: `w${i + 1}`,
    type: uninstalled ? 'pass_uninstalled' : 'pass_installed',
    customerId: fan.id, customerName: fan.name,
    ticketId: `T-${(482190 + i * 37).toString()}`,
    eventName: GAMES[i % GAMES.length],
    at: iso(NOW.getTime() - (i * 2.7 + 0.4) * 3600000),
  };
});
export const WALLET_STATS = { installed30d: 11904, uninstalled30d: 612, ticketsSold30d: 19200 };

// Sample contacts shown in previews ("5 contacts that will be sent")
export const SAMPLE_CONTACTS = FANS.slice(0, 5).map((f, i) => ({
  ...f, email: `${f.name.split(' ')[0].toLowerCase()}.${(f.name.split(' ')[1] || 'fan').toLowerCase()}@example.com`,
  consent: i !== 3,
}));

// ── Helpers ─────────────────────────────────────────────────────────────────
export const fmt = (n) => new Intl.NumberFormat('en-US').format(Math.round(n)).replace(/,/g, ' ');
export function ago(isoDate) {
  const ms = NOW - new Date(isoDate);
  if (ms < 0) {
    const h = Math.round(-ms / 3600000);
    return h < 24 ? `in ${h} h` : `in ${Math.round(h / 24)} d`;
  }
  const m = Math.round(ms / 60000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
export const fmtDateTime = (isoDate) => new Date(isoDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const within30d = (isoDate) => NOW - new Date(isoDate) <= 30 * DAY;
export const nowIso = () => NOW.toISOString();
