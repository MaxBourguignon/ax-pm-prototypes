/**
 * Mock data for the Pro Pack AI dashboarding prototype (Lot 1).
 * Example client "Demo Events", shaped on a ticketing client profile.
 * ALL NUMBERS ARE FAKE. No real client figures.
 */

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

/* Tiles. form: number | line | bars | cumulative */
export const TILES = {
  tickets: { id: 'tickets', title: 'Tickets sold', form: 'number', value: 6180, previous: 5420, fmt: 'int',
    calc: def('count', 'Tickets', ['Event = selected event', 'Order date in period'], 'A ticket is one product item of type "ticket" on an order that is not cancelled. Version 1.') },
  revenue: { id: 'revenue', title: 'Gross revenue', form: 'number', value: 287400, previous: 251900, fmt: 'eur',
    calc: def('count', 'Gross revenue (€)', ['Event = selected event', 'Order date in period'], 'Gross revenue = number of items × price incl. VAT, cancelled orders excluded. Version 1.') },
  buyers: { id: 'buyers', title: 'Unique buyers', form: 'number', value: 3410, previous: 3120, fmt: 'int',
    calc: def('count', 'People (main buyer)', ['Event = selected event', 'Is main buyer = yes'], 'A buyer is the contact who placed the order. Version 1.') },
  perweek: { id: 'perweek', title: 'Tickets sold per week', form: 'line', series: PER_WEEK,
    calc: def('over time', 'Tickets per week', ['Event = selected event'], 'Week = ISO week of the order date. Version 1.') },
  cumulative: { id: 'cumulative', title: 'Sales to event day, cumulative', form: 'cumulative', series: CUMULATIVE,
    calc: def('over time', 'Tickets, cumulative', ['Event = selected event'], 'Weeks counted from sale start, so editions line up. Version 1.') },
  age: { id: 'age', title: 'Buyers by age group', form: 'bars',
    rows: [{ label: '18-24', value: 980 }, { label: '25-34', value: 1320 }, { label: '35-44', value: 640 }, { label: '45-54', value: 310 }, { label: '55+', value: 160 }],
    calc: def('break down', 'People (main buyer)', ['Event = selected event', 'Split by age group'], 'Age on the order date, from the contact birth date. Contacts without a birth date are left out (12%). Version 1.') },
  city: { id: 'city', title: 'Buyers by city, top 5', form: 'bars',
    rows: [{ label: 'Amsterdam', value: 720 }, { label: 'Utrecht', value: 410 }, { label: 'Rotterdam', value: 380 }, { label: 'Haarlem', value: 210 }, { label: 'Den Haag', value: 190 }],
    calc: def('break down', 'People (main buyer)', ['Event = selected event', 'Split by city'], 'City from the contact address. Version 1.') },
  optins: { id: 'optins', title: 'Contacts with marketing opt-in', form: 'number', value: 41250, previous: 38900, fmt: 'int',
    calc: def('count', 'People', ['Marketing opt-in = yes (Brevo)'], 'Opt-in from the Brevo permission list. Version 1.') },
  profiles: { id: 'profiles', title: 'Unique profiles', form: 'number', value: 58730, previous: 55010, fmt: 'int',
    calc: def('count', 'People', ['All contacts'], 'One profile per unique contact after deduplication. Version 1.') },
  last24: { id: 'last24', title: 'Orders in the last 24 hours', form: 'number', value: 142, previous: 118, fmt: 'int',
    calc: def('count', 'Orders', ['Event = selected event', 'Order date = yesterday'], 'Based on the daily import: "last 24 hours" is the last full day. Version 1.') },
};

export const READY_MADE = [
  { id: 'fanbase', name: 'Fanbase', desc: 'Who your fans are and whether your reachable base grows', tiles: ['profiles', 'optins', 'age', 'city'], looker: true },
  { id: 'ticketing', name: 'Ticketing', desc: 'Ticket sales, revenue and buyers per event', tiles: ['tickets', 'revenue', 'buyers', 'perweek', 'age', 'city'], looker: true },
  { id: 'live', name: 'Live ticketing', desc: 'Events on sale now, day by day', tiles: ['last24', 'tickets', 'perweek'], looker: true },
  { id: 'compare', name: 'Comparative ticketing', desc: 'This edition against another', tiles: ['tickets', 'revenue', 'cumulative', 'age'], looker: true, defaultCompare: 'prev' },
];

export const INITIAL_MINE = [
  { id: 'm1', name: 'Summer Festival: weekly check', owner: 'Sanne de Vries', shared: 2, tiles: ['tickets', 'cumulative', 'city'], defaultCompare: 'prev' },
];

export const EXAMPLE_QUESTIONS = [
  'Tickets per week for Summer Festival 2026, against last edition',
  'How many returning buyers do we have this edition?',
  'Buyers by age group for the VIP list',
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
        { label: 'Bought at Summer Festival 2025 too', tile: { id: 'ret-a', title: 'Returning buyers (bought at the 2025 edition)', form: 'number', value: 1280, previous: 1150, fmt: 'int',
          calc: def('count', 'People (main buyer)', ['Event = Summer Festival 2026', 'Also bought: Summer Festival 2025'], 'Returning = main buyer at this edition who was also a main buyer at the previous edition. Version 1.') } },
        { label: 'Bought at any earlier event', tile: { id: 'ret-b', title: 'Returning buyers (any earlier event)', form: 'number', value: 1960, previous: 1790, fmt: 'int',
          calc: def('count', 'People (main buyer)', ['Event = Summer Festival 2026', 'Bought before: any event'], 'Returning = main buyer at this edition with any earlier order. Version 1.') } },
      ] };
  }
  if (q.includes('age')) {
    return { kind: 'tile', tile: { ...TILES.age, id: 'age-vip', title: 'Buyers by age group, VIP list',
      rows: [{ label: '18-24', value: 40 }, { label: '25-34', value: 160 }, { label: '35-44', value: 210 }, { label: '45-54', value: 130 }, { label: '55+', value: 60 }],
      calc: def('break down', 'People (main buyer)', ['Audience = VIP list (Brevo)', 'Split by age group'], TILES.age.calc.definition) } };
  }
  return { kind: 'tile', tile: { ...TILES.perweek, id: 'perweek-ask', title: 'Tickets per week, Summer Festival 2026 vs 2025',
    calc: def('over time', 'Tickets per week', ['Event = Summer Festival 2026', 'Compare: Summer Festival 2025'], TILES.perweek.calc.definition) } };
}
