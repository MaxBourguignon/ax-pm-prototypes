/**
 * Mock data for the Pro Pack AI dashboarding prototype (Lot 1).
 * Example client "Demo Events", shaped on a ticketing client profile.
 * ALL NUMBERS ARE FAKE. No real client figures.
 */

import { vizOptions } from './vizCatalog';

export const ACCOUNT = { name: 'Demo Events' };
export const DATA_AS_OF = '29 Nov 2026';

export const EVENTS = [
  { value: 'sf26', label: 'Summer Festival 2026 (on sale)' },
  { value: 'sf25', label: 'Summer Festival 2025' },
  { value: 'wn26', label: 'Winter Nights 2026' },
];

export const PERIODS = [
  { value: 'sale', label: 'Since sale start' },
  { value: '30d', label: 'Last 30 days' },
  { value: '7d', label: 'Last 7 days' },
];

export const AUDIENCES = [
  { value: 'all', label: 'All contacts' },
  { value: 'optin', label: 'Newsletter opt-in' },
  { value: 'ret25', label: 'Returning buyers 2025' },
  { value: 'vip', label: 'VIP list (Brevo)' },
];

export const COMPARE = [
  { value: 'none', label: 'No comparison' },
  { value: 'prev', label: 'Previous edition' },
  { value: 'lastyear', label: 'Same period last year' },
];

export const COLLEAGUES = [
  { id: 'u1', name: 'Sanne de Vries', role: 'Marketing' },
  { id: 'u2', name: 'Tom Bakker', role: 'Ticketing' },
  { id: 'u3', name: 'Lisa Jansen', role: 'Management' },
];

/* Weekly series to event day: this edition (partial) against the previous one. */
const weeks = Array.from({ length: 16 }, (_, i) => `W${i + 1}`);
const prevCum = [820, 1540, 2110, 2680, 3190, 3720, 4300, 4810, 5420, 6100, 6850, 7700, 8640, 9800, 11200, 12600];
const curCum = [910, 1720, 2390, 2980, 3480, 3990, 4520, 5010, 5560, 6180];
export const CUMULATIVE = weeks.map((w, i) => ({ x: w, current: curCum[i] ?? null, previous: prevCum[i] }));
export const PER_WEEK = weeks.slice(0, 10).map((w, i) => ({
  x: w,
  current: curCum[i] - (curCum[i - 1] ?? 0),
  previous: prevCum[i] - (prevCum[i - 1] ?? 0),
}));

const def = (tool, measure, conditions, definition) => ({ tool, measure, conditions, definition });

/**
 * Tiles are specs: { id, title, shape, data, calc, viz }.
 * mk() picks the best-fitting visual for the data shape (vizCatalog.js); pass a viz to override.
 * To add a tile: one mk() line here, then put its id on a dashboard below.
 */
export const mk = (id, title, shape, data, calc, viz) => ({
  id, title, shape, data, calc, viz: viz ?? vizOptions({ shape, data })[0],
});

const hours = ['10h', '12h', '14h', '16h', '18h', '20h', '22h'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const heat = [
  [12, 30, 26, 22, 35, 52, 41], [10, 28, 24, 20, 33, 49, 38], [14, 33, 29, 25, 40, 58, 44],
  [16, 35, 31, 28, 44, 66, 51], [18, 38, 34, 33, 61, 92, 70], [25, 44, 47, 42, 55, 71, 48], [22, 40, 39, 30, 37, 45, 29],
];

export const TILES = Object.fromEntries([
  mk('tickets', 'Tickets sold', 'single', { value: 6180, previous: 5420, fmt: 'int' },
    def('count', 'Tickets', ['Event = selected event', 'Order date in period'], 'A ticket is one product item of type "ticket" on an order that is not cancelled. Version 1.')),
  mk('revenue', 'Gross revenue', 'single', { value: 287400, previous: 251900, fmt: 'eur' },
    def('count', 'Gross revenue (€)', ['Event = selected event', 'Order date in period'], 'Gross revenue = number of items × price incl. VAT, cancelled orders excluded. Version 1.')),
  mk('target', 'Tickets against sales target', 'single', { value: 6180, previous: 5420, target: 9000, fmt: 'int' },
    def('count', 'Tickets', ['Event = selected event'], 'Target is set by the client on the event, not calculated. Version 1.')),
  mk('buyers', 'Unique buyers', 'single', { value: 3410, previous: 3120, fmt: 'int' },
    def('count', 'People (main buyer)', ['Event = selected event', 'Is main buyer = yes'], 'A buyer is the contact who placed the order. Version 1.')),
  mk('perweek', 'Tickets sold per week', 'series', { series: PER_WEEK },
    def('over time', 'Tickets per week', ['Event = selected event'], 'Week = ISO week of the order date. Version 1.')),
  mk('cumulative', 'Sales to event day, cumulative', 'series', { series: CUMULATIVE, alwaysCompare: true },
    def('over time', 'Tickets, cumulative', ['Event = selected event'], 'Weeks counted from sale start, so editions line up. Version 1.')),
  mk('age', 'Buyers by age group', 'category',
    { rows: [{ label: '18-24', value: 980 }, { label: '25-34', value: 1320 }, { label: '35-44', value: 640 }, { label: '45-54', value: 310 }, { label: '55+', value: 160 }], labelName: 'Age group', valueName: 'Buyers' },
    def('break down', 'People (main buyer)', ['Event = selected event', 'Split by age group'], 'Age on the order date, from the contact birth date. Contacts without a birth date are left out (12%). Version 1.')),
  mk('city', 'Buyers by city, top 5', 'category',
    { rows: [{ label: 'Amsterdam', value: 720 }, { label: 'Utrecht', value: 410 }, { label: 'Rotterdam', value: 380 }, { label: 'Haarlem', value: 210 }, { label: 'Den Haag', value: 190 }], labelName: 'City', valueName: 'Buyers' },
    def('break down', 'People (main buyer)', ['Event = selected event', 'Split by city'], 'City from the contact address. Version 1.')),
  mk('types', 'Tickets by ticket type', 'category',
    { rows: [{ label: 'Day ticket', value: 3120 }, { label: 'Weekend', value: 1940 }, { label: 'VIP', value: 610 }, { label: 'Camping', value: 510 }], whole: true, labelName: 'Ticket type', valueName: 'Tickets' },
    def('break down', 'Tickets', ['Event = selected event', 'Split by ticket type'], 'Ticket type = product name on the order line. Version 1.')),
  mk('funnel', 'From opt-in to buyer', 'category',
    { rows: [{ label: 'Opt-in contacts', value: 41250 }, { label: 'Opened a campaign', value: 17800 }, { label: 'Clicked', value: 4960 }, { label: 'Bought a ticket', value: 1430 }], ordered: true, labelName: 'Step', valueName: 'People' },
    def('break down', 'People', ['Marketing opt-in = yes', 'Campaigns for selected event', 'Steps in fixed order'], 'Each step counts people who also passed the step before. Version 1.')),
  mk('heat', 'Orders by weekday and hour', 'matrix', { rowLabels: days, colLabels: hours, values: heat },
    def('break down', 'Orders', ['Event = selected event', 'Split by weekday and by hour'], 'Order time in the venue time zone, grouped per 2 hours. Version 1.')),
  mk('events', 'Events on sale', 'table',
    { columns: ['Event', 'Tickets', 'Revenue (€)', 'Days to go'], rows: [['Summer Festival 2026', 6180, 287400, 214], ['Winter Nights 2026', 1240, 48600, 19], ['Spring Club Night', 380, 9500, 120]] },
    def('break down', 'Tickets and revenue', ['Events with sale open', 'One row per event'], 'Revenue as in Gross revenue. Version 1.')),
  mk('optins', 'Contacts with marketing opt-in', 'single', { value: 41250, previous: 38900, fmt: 'int' },
    def('count', 'People', ['Marketing opt-in = yes (Brevo)'], 'Opt-in from the Brevo permission list. Version 1.')),
  mk('profiles', 'Unique profiles', 'single', { value: 58730, previous: 55010, fmt: 'int' },
    def('count', 'People', ['All contacts'], 'One profile per unique contact after deduplication. Version 1.')),
  mk('last24', 'Orders in the last 24 hours', 'single', { value: 142, previous: 118, fmt: 'int' },
    def('count', 'Orders', ['Event = selected event', 'Order date = yesterday'], 'Based on the daily import: "last 24 hours" is the last full day. Version 1.')),
].map((t) => [t.id, t]));

export const READY_MADE = [
  { id: 'fanbase', name: 'Fanbase', desc: 'Who your fans are and whether your reachable base grows', tiles: ['profiles', 'optins', 'age', 'city'], looker: true },
  { id: 'ticketing', name: 'Ticketing', desc: 'Ticket sales, revenue and buyers per event', tiles: ['tickets', 'revenue', 'buyers', 'perweek', 'age', 'city'], looker: true },
  { id: 'live', name: 'Live ticketing', desc: 'Events on sale now, day by day', tiles: ['last24', 'tickets', 'target', 'perweek', 'events'], looker: true },
  { id: 'compare', name: 'Comparative ticketing', desc: 'This edition against another', tiles: ['tickets', 'revenue', 'cumulative', 'age'], looker: true, defaultCompare: 'prev' },
];

export const INITIAL_MINE = [
  { id: 'm1', name: 'Summer Festival: weekly check', owner: 'Sanne de Vries', shared: 2, tiles: ['tickets', 'cumulative', 'city'], defaultCompare: 'prev' },
  { id: 'm2', name: 'Visual catalogue (prototype only)', owner: 'Prototype', shared: 0, tiles: ['target', 'tickets', 'types', 'perweek', 'funnel', 'heat', 'city', 'events'], defaultCompare: 'prev' },
];

export const EXAMPLE_QUESTIONS = [
  'Tickets per week for Summer Festival 2026, against last edition',
  'How many returning buyers do we have this edition?',
  'Buyers by age group for the VIP list',
  'When do people buy? Orders by weekday and hour',
  'From opt-in to buyer: where do people drop out?',
  'Tickets by ticket type',
  'Will the weather affect sales this weekend?',
];

/* Scripted stand-in for the AI. It never calculates: it picks a tool and fills parameters. */
export function scriptFor(question) {
  const q = question.toLowerCase();
  if (q.includes('weather')) {
    return { kind: 'refuse', missing: 'weather data', text: "I can't answer this: weather data isn't in your Arenametrix data. I can show sales per day, so you can compare weekends yourself.", nearest: 'Tickets sold per week' };
  }
  if (q.includes('returning')) {
    return { kind: 'askBack', text: '"Returning" can mean two things. Which one do you mean?',
      options: [
        { label: 'Bought at Summer Festival 2025 too', tile: mk('ret-a', 'Returning buyers (bought at the 2025 edition)', 'single', { value: 1280, previous: 1150, fmt: 'int' },
          def('count', 'People (main buyer)', ['Event = Summer Festival 2026', 'Also bought: Summer Festival 2025'], 'Returning = main buyer at this edition who was also a main buyer at the previous edition. Version 1.')) },
        { label: 'Bought at any earlier event', tile: mk('ret-b', 'Returning buyers (any earlier event)', 'single', { value: 1960, previous: 1790, fmt: 'int' },
          def('count', 'People (main buyer)', ['Event = Summer Festival 2026', 'Bought before: any event'], 'Returning = main buyer at this edition with any earlier order. Version 1.')) },
      ] };
  }
  if (q.includes('weekday') || q.includes('hour')) return { kind: 'tile', tile: TILES.heat };
  if (q.includes('drop out') || q.includes('opt-in to')) return { kind: 'tile', tile: TILES.funnel };
  if (q.includes('ticket type')) return { kind: 'tile', tile: TILES.types };
  if (q.includes('age')) {
    return { kind: 'tile', tile: mk('age-vip', 'Buyers by age group, VIP list', 'category',
      { ...TILES.age.data, rows: [{ label: '18-24', value: 40 }, { label: '25-34', value: 160 }, { label: '35-44', value: 210 }, { label: '45-54', value: 130 }, { label: '55+', value: 60 }] },
      def('break down', 'People (main buyer)', ['Audience = VIP list (Brevo)', 'Split by age group'], TILES.age.calc.definition)) };
  }
  return { kind: 'tile', tile: mk('perweek-ask', 'Tickets per week, Summer Festival 2026 vs 2025', 'series', { series: PER_WEEK, alwaysCompare: true },
    def('over time', 'Tickets per week', ['Event = Summer Festival 2026', 'Compare: Summer Festival 2025'], TILES.perweek.calc.definition)) };
}
