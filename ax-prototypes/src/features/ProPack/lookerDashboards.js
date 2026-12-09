/**
 * Ready-made dashboards modelled on the seven most used Looker dashboards
 * (Fanalists Looker inventory of 27 November 2026, read from the Looker API;
 * use measured 24 August to 23 November 2026). Each one keeps the Looker
 * structure: key figures on top, then trends, splits and "statistics per"
 * tables, with the dashboard's own filters. Tile titles are the Looker tile
 * titles in English; the selection is shortened (Looker has 13 to 45 tiles).
 *
 * ALL NUMBERS ARE FAKE. Example client "Demo Events".
 *
 * Comparison rule (Cédric, relayed by Joost on 9 December): past values are
 * not stored, so a comparison is the same query on an earlier date window.
 * Tiles on contacts, opt-ins or other current states carry no `previous`.
 */
import { vizOptions } from './vizCatalog';

const t = (id, title, shape, data, calc, viz) => ({ id, title, shape, data, calc, viz: viz ?? vizOptions({ shape, data })[0] });
const sec = (id, title) => ({ id, title, shape: 'section' });
const def = (tool, measure, conditions, definition) => ({ tool, measure, conditions, definition });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const series = (cur, prev) => cur.map((v, i) => ({ x: MONTHS[i] ?? `W${i + 1}`, current: v, previous: prev?.[i] ?? null }));
const days = (cur, prev) => cur.map((v, i) => ({ x: `D-${cur.length - i}`, current: v, previous: prev?.[i] ?? null }));

const AGE = [{ label: '18-24', value: 6120 }, { label: '25-34', value: 14380 }, { label: '35-44', value: 12950 }, { label: '45-54', value: 9870 }, { label: '55-64', value: 5410 }, { label: '65+', value: 2240 }];
const CITY = [{ label: 'Amsterdam', value: 7420 }, { label: 'Rotterdam', value: 4310 }, { label: 'Utrecht', value: 3980 }, { label: 'The Hague', value: 2760 }, { label: 'Eindhoven', value: 1940 }, { label: 'Other', value: 9120 }];

/* ── Filters per dashboard (Looker filter names, in English) ─────────────── */
const opt = (...xs) => xs.map((x) => ({ value: x, label: x }));
const F = {
  orderDate: { id: 'orderDate', label: 'Order date', options: opt('Last 365 days', 'Last 90 days', 'Last 30 days', 'This year'), def: 'Last 365 days' },
  eventDate: { id: 'eventDate', label: 'Event date', options: opt('Any', 'Upcoming', 'Past'), def: 'Any' },
  event: { id: 'event', label: 'Event', options: opt('All events', 'Summer Festival 2026', 'Summer Festival 2025', 'Winter Nights 2026'), def: 'All events' },
  edition: { id: 'edition', label: 'Event edition', options: opt('All editions', '2026', '2025', '2024'), def: 'All editions' },
  brand: { id: 'brand', label: 'Event brand', options: opt('All brands', 'Summer Festival', 'Winter Nights', 'Club Nights'), def: 'All brands' },
  season: { id: 'season', label: 'Event season', options: opt('All seasons', '2026', '2025'), def: 'All seasons' },
  productType: { id: 'productType', label: 'Product type', options: opt('All types', 'Day ticket', 'Weekend ticket', 'VIP', 'Camping', 'Parking'), def: 'All types' },
  classification: { id: 'classification', label: 'Product classification', options: opt('All', 'Ticket', 'Add-on'), def: 'All' },
  section: { id: 'section', label: 'Seat section', options: opt('All sections', 'Main stage', 'Balcony', 'Floor'), def: 'All sections' },
  mainBuyer: { id: 'mainBuyer', label: 'Is main buyer', options: opt('Any', 'Yes', 'No'), def: 'Any' },
  personalised: { id: 'personalised', label: 'Is personalised ticket', options: opt('Any', 'Yes', 'No'), def: 'Any' },
  country: { id: 'country', label: 'Country', options: opt('All countries', 'Netherlands', 'Belgium', 'Germany'), def: 'All countries' },
  audience: { id: 'audience', label: 'Audience', options: opt('All contacts', 'Newsletter opt-in', 'Returning buyers 2025', 'VIP list (Brevo)'), def: 'All contacts' },
  paid: { id: 'paid', label: 'Paid ticket', options: opt('Yes', 'No', 'Yes and no'), def: 'Yes' },
  salesPoint: { id: 'salesPoint', label: 'Sales point', options: opt('All', 'Online', 'Box office', 'Partner resale'), def: 'All' },
  live: { id: 'live', label: 'Is the sale live?', options: opt('Yes', 'No'), def: 'Yes' },
  compareBy: { id: 'compareBy', label: 'Compare by', options: opt('Event title', 'Event edition', 'Event brand', 'Order year'), def: 'Event title' },
  orderYear: { id: 'orderYear', label: 'Order year', options: opt('All years', '2026', '2025'), def: 'All years' },
  eventOverlap: { id: 'eventOverlap', label: 'Event (overlap)', options: opt('Summer Festival 2025', 'Winter Nights 2026', 'Club Nights 2026'), def: 'Summer Festival 2025' },
  brandOverlap: { id: 'brandOverlap', label: 'Event brand (overlap)', options: opt('Winter Nights', 'Club Nights'), def: 'Winter Nights' },
  ageGroup: { id: 'ageGroup', label: 'Age group', options: opt('All ages', '18-24', '25-34', '35-44', '45+'), def: 'All ages' },
  gender: { id: 'gender', label: 'Gender', options: opt('All', 'Female', 'Male', 'Unknown'), def: 'All' },
  subscription: { id: 'subscription', label: 'Subscription name', options: opt('Any', 'Festival club'), def: 'Any' },
  activation: { id: 'activation', label: 'Activation name', options: opt('All activations', 'Line-up contest', 'Early bird form', 'Newsletter pop-up'), def: 'All activations' },
  activationType: { id: 'activationType', label: 'Activation type', options: opt('All types', 'Contest', 'Form', 'Pop-up'), def: 'All types' },
  startDate: { id: 'startDate', label: 'Start date', options: opt('Last 365 days', 'Last 90 days', 'This year'), def: 'Last 365 days' },
};

/* ── Tiles ────────────────────────────────────────────────────────────────── */
const L = [
  // Fanbase
  sec('fb-s1', 'Reach'),
  t('fb-profiles', 'Unique profiles', 'single', { value: 58730, previous: null, fmt: 'int' }, def('count', 'People', ['All contacts'], 'One profile per unique contact after deduplication. Current value only: no comparison.')),
  t('fb-optin', 'Profiles with active customer opt-in', 'single', { value: 41250, previous: null, fmt: 'int' }, def('count', 'People', ['Customer opt-in = yes'], 'Current opt-in status. Current value only: no comparison.')),
  t('fb-news', 'Profiles with newsletter opt-in', 'single', { value: 36900, previous: null, fmt: 'int' }, def('count', 'People', ['Newsletter opt-in = yes'], 'Current opt-in status.')),
  t('fb-partner', 'Profiles with partner opt-in', 'single', { value: 9850, previous: null, fmt: 'int' }, def('count', 'People', ['Partner opt-in = yes'], 'Current opt-in status.')),
  t('fb-growth', 'Growth of reachable contacts (new opt-ins per month)', 'series', { series: series([1820, 1640, 2210, 2480, 3920, 4610, 3100, 2280, 1980, 2140, 2390, 2720], [1500, 1420, 1990, 2100, 3310, 4080, 2900, 2010, 1820, 1930, 2050, 2380]) }, def('over time', 'New opt-ins', ['Split by month of opt-in date'], 'Counted on the opt-in date, so a month can be compared with the same month last year.')),
  t('fb-rich', 'Personal data completeness', 'category', { rows: [{ label: 'Email', value: 98 }, { label: 'Gender', value: 72 }, { label: 'Postcode', value: 66 }, { label: 'Phone', value: 61 }, { label: 'Birth date', value: 54 }], labelName: 'Field', valueName: '% filled' }, def('break down', '% of profiles with the field filled', ['All contacts'], 'Share of profiles where the field is not empty. Current value only.')),
  sec('fb-s2', 'Who your fans are'),
  t('fb-avgage', 'Average age', 'single', { value: 34, previous: null, fmt: 'int' }, def('average', 'Age', ['Profiles with a birth date'], 'Average of today\'s age.')),
  t('fb-medage', 'Median age', 'single', { value: 32, previous: null, fmt: 'int' }, def('median', 'Age', ['Profiles with a birth date'], 'Median of today\'s age.')),
  t('fb-gender', 'Gender', 'category', { rows: [{ label: 'Female', value: 27410 }, { label: 'Male', value: 24980 }, { label: 'Unknown', value: 6340 }], whole: true }, def('break down', 'People', ['Split by gender'], 'Gender as recorded on the profile.')),
  t('fb-age', 'Age groups', 'category', { rows: AGE, ordered: false }, def('break down', 'People', ['Split by age group'], 'Today\'s age.'), 'column'),
  t('fb-city', 'Top 10 cities', 'category', { rows: CITY }, def('break down', 'People', ['Split by city', 'Top 10'], 'City from the profile address.')),
  t('fb-country', 'Top 10 countries', 'category', { rows: [{ label: 'Netherlands', value: 49210 }, { label: 'Belgium', value: 5120 }, { label: 'Germany', value: 2480 }, { label: 'United Kingdom', value: 860 }, { label: 'Other', value: 1060 }] }, def('break down', 'People', ['Split by country', 'Top 10'], 'Country from the profile address.')),
  sec('fb-s3', 'Audiences'),
  t('fb-aud', 'Audiences overview', 'table', { columns: ['Audience', 'Profiles', 'With opt-in', 'Opt-in %'], rows: [['Newsletter opt-in', 36900, 36900, '100%'], ['Returning buyers 2025', 8420, 6110, '73%'], ['VIP list (Brevo)', 610, 590, '97%'], ['Festival club members', 2240, 1980, '88%']] }, def('break down', 'People', ['One row per audience'], 'Audience size today.')),
  t('fb-statcity', 'Statistics per city', 'table', { columns: ['City', 'Profiles', 'Opt-in %', 'Average age'], rows: [['Amsterdam', 7420, '74%', 31], ['Rotterdam', 4310, '69%', 33], ['Utrecht', 3980, '72%', 30], ['The Hague', 2760, '68%', 35]] }, def('break down', 'People', ['One row per city'], 'Current values.')),

  // Ticketing
  sec('tk-s1', 'Key figures'),
  t('tk-rev', 'Total gross revenue', 'single', { value: 1284300, previous: 1162900, fmt: 'eur' }, def('sum', 'Gross revenue', ['Paid tickets', 'Order date in the last 365 days'], 'Sum of the ticket price including fees, before refunds.')),
  t('tk-sold', 'Total products sold', 'single', { value: 27460, previous: 25110, fmt: 'int' }, def('count', 'Products', ['Paid tickets', 'Order date in the last 365 days'], 'Every ticket and add-on counts as one product.')),
  t('tk-prof', 'Total unique profiles', 'single', { value: 14820, previous: 13900, fmt: 'int' }, def('count', 'People (main buyer)', ['Paid tickets'], 'Distinct main buyers in the period.')),
  t('tk-rpp', 'Average gross revenue per profile', 'single', { value: 86.7, previous: 83.7, fmt: 'eur' }, def('average', 'Gross revenue per main buyer', ['Paid tickets'], 'Total gross revenue divided by unique profiles.')),
  t('tk-rpo', 'Average gross revenue per order', 'single', { value: 112.4, previous: 108.9, fmt: 'eur' }, def('average', 'Gross revenue per order', ['Paid tickets'], 'Total gross revenue divided by unique orders.')),
  t('tk-ppo', 'Average products per order', 'single', { value: 2.4, previous: 2.3, fmt: 'dec' }, def('average', 'Products per order', ['Paid tickets'], 'Products sold divided by unique orders.')),
  t('tk-pers', 'Personalised tickets', 'single', { value: 19340, previous: 16120, fmt: 'int' }, def('count', 'Tickets', ['Is personalised ticket = yes'], 'Tickets moved to the name of their owner.')),
  t('tk-ret', 'Returning customers', 'single', { value: 5310, previous: 4870, fmt: 'int' }, def('count', 'People', ['Bought before this period'], 'Main buyers with an earlier order.')),
  sec('tk-s2', 'Sales over time'),
  t('tk-mom', 'Products sold month over month', 'series', { series: series([1210, 1480, 1920, 2310, 3880, 4620, 3010, 2240, 1890, 1720, 1610, 1550], [1100, 1320, 1810, 2160, 3420, 4210, 2890, 2050, 1720, 1600, 1480, 1350]) }, def('over time', 'Products sold', ['Split by order month'], 'Counted on the order date: each month compares with the same month a year earlier.')),
  t('tk-revmom', 'Revenue month over month', 'series', { series: series([56100, 68400, 89200, 107300, 181200, 216900, 140300, 104100, 88200, 80100, 75200, 77300], [50300, 60800, 82100, 98500, 157400, 193800, 131200, 93400, 79100, 73600, 67900, 61800]) }, def('over time', 'Gross revenue', ['Split by order month'], 'Counted on the order date.'), 'line'),
  sec('tk-s3', 'Products and sales points'),
  t('tk-byevent', 'Products sold and gross revenue', 'table', { columns: ['Event', 'Products sold', 'Gross revenue (€)', 'Unique profiles'], rows: [['Summer Festival 2026', 6180, 287400, 3410], ['Summer Festival 2025', 12600, 581300, 6920], ['Winter Nights 2026', 1240, 48600, 880], ['Club Nights (all)', 7440, 367000, 4210]] }, def('break down', 'Products and revenue', ['One row per event'], 'Same definitions as the key figures.')),
  t('tk-type', 'Products sold per product type', 'category', { rows: [{ label: 'Day ticket', value: 11940 }, { label: 'Weekend ticket', value: 8310 }, { label: 'Camping', value: 3420 }, { label: 'VIP', value: 1880 }, { label: 'Parking', value: 1910 }] }, def('break down', 'Products', ['Split by product type'], 'Product type from the ticketing system.')),
  t('tk-point', 'Products sold per sales point', 'category', { rows: [{ label: 'Online', value: 21640 }, { label: 'Partner resale', value: 3410 }, { label: 'Box office', value: 2410 }], whole: true }, def('break down', 'Products', ['Split by sales point'], 'Where the order was placed.')),
  t('tk-scan', 'Scan results per event', 'table', { columns: ['Event', 'Sold', 'Scanned', 'Scan rate'], rows: [['Summer Festival 2025', 12600, 11210, '89%'], ['Club Nights, October', 2480, 2050, '83%'], ['Club Nights, November', 2610, 2260, '87%']] }, def('break down', 'Tickets', ['Past events', 'One row per event'], 'Scanned = at least one valid scan at the entrance.')),
  sec('tk-s4', 'Buyers'),
  t('tk-retev', 'Returning customers per event', 'category', { rows: [{ label: 'Summer Festival 2026', value: 1280 }, { label: 'Winter Nights 2026', value: 420 }, { label: 'Club Nights, November', value: 610 }] }, def('break down', 'People', ['Bought at an earlier event too'], 'Main buyers with an order for an earlier event.'), 'column'),
  t('tk-statage', 'Statistics per age group', 'table', { columns: ['Age group', 'Profiles', 'Products', 'Revenue per profile (€)'], rows: [['18-24', 2810, 5920, 71], ['25-34', 5120, 10240, 88], ['35-44', 3640, 6920, 95], ['45+', 3250, 4380, 84]] }, def('break down', 'People and products', ['One row per age group'], 'Age at the order date.')),
  t('tk-statgender', 'Statistics per gender', 'table', { columns: ['Gender', 'Profiles', 'Products', 'Revenue per profile (€)'], rows: [['Female', 7210, 13110, 84], ['Male', 6420, 12530, 90], ['Unknown', 1190, 1820, 79]] }, def('break down', 'People and products', ['One row per gender'], 'Gender as recorded on the profile.')),

  // Live ticketing
  sec('lv-s1', 'Now on sale'),
  t('lv-24', 'Orders in the last 24 hours', 'single', { value: 142, previous: 118, fmt: 'int' }, def('count', 'Orders', ['Is the sale live = yes', 'Order date = yesterday'], 'Daily import: the last full day.')),
  t('lv-rev', 'Total gross revenue', 'single', { value: 336000, previous: 301200, fmt: 'eur' }, def('sum', 'Gross revenue', ['Events on sale now'], 'Gross revenue of events whose sale is live.')),
  t('lv-sold', 'Total products sold', 'single', { value: 7420, previous: 6610, fmt: 'int' }, def('count', 'Products', ['Events on sale now'], 'Every ticket and add-on counts as one product.')),
  t('lv-rpo', 'Average gross revenue per order', 'single', { value: 109.6, previous: 104.2, fmt: 'eur' }, def('average', 'Gross revenue per order', ['Events on sale now'], 'Total gross revenue divided by orders.')),
  t('lv-events', 'Live events', 'table', { columns: ['Event', 'Products sold', 'Revenue (€)', 'Days to go'], rows: [['Summer Festival 2026', 6180, 287400, 214], ['Winter Nights 2026', 1240, 48600, 19]] }, def('break down', 'Products and revenue', ['Is the sale live = yes', 'One row per event'], 'Days to go counted from today.')),
  sec('lv-s2', 'Day by day'),
  t('lv-perday', 'Sales per day', 'series', { series: days([88, 102, 95, 140, 210, 188, 120, 96, 91, 133, 162, 205, 176, 142], [70, 81, 90, 118, 176, 160, 101, 88, 85, 110, 141, 170, 150, 118]) }, def('over time', 'Products sold', ['Split by order date', 'Last 14 days'], 'Counted on the order date, against the same days before the previous edition.'), 'column'),
  t('lv-cum', 'Product sales cumulative to event', 'series', { series: [820, 1540, 2110, 2680, 3190, 3720, 4300, 4810, 5420, 6100, 6850, 7700].map((p, i) => ({ x: `W${i + 1}`, current: [910, 1720, 2390, 2980, 3480, 3990, 4520, 5010, 5560, 6180][i] ?? null, previous: p })), alwaysCompare: true }, def('over time', 'Products sold, cumulative', ['Summer Festival 2026', 'Weeks since sale start'], 'Running total per week since the sale started, against the previous edition.')),
  t('lv-dayevent', 'Sales per day per event', 'table', { columns: ['Day', 'Summer Festival 2026', 'Winter Nights 2026'], rows: [['Today -1', 118, 24], ['Today -2', 96, 31], ['Today -3', 140, 22], ['Today -4', 102, 19]] }, def('break down', 'Products sold', ['Split by order date and event'], 'Counted on the order date.')),
  t('lv-type', 'Products sold per product type', 'category', { rows: [{ label: 'Day ticket', value: 3120 }, { label: 'Weekend ticket', value: 2410 }, { label: 'Camping', value: 980 }, { label: 'VIP', value: 510 }, { label: 'Parking', value: 400 }] }, def('break down', 'Products', ['Events on sale now', 'Split by product type'], 'Product type from the ticketing system.')),

  // Comparative ticketing
  sec('cp-s1', 'Edition against edition'),
  t('cp-table', 'Products sold and revenue', 'table', { columns: ['Edition', 'Products sold', 'Revenue (€)', 'Unique profiles', 'Orders'], rows: [['Summer Festival 2026 (on sale)', 6180, 287400, 3410, 2560], ['Summer Festival 2025, same day', 5420, 251900, 3120, 2290], ['Summer Festival 2025, final', 12600, 581300, 6920, 5190]] }, def('break down', 'Products and revenue', ['Compare by = event title'], 'Same day = the same number of days before the event.')),
  t('cp-cum', 'Product sales cumulative to event', 'series', { series: [820, 1540, 2110, 2680, 3190, 3720, 4300, 4810, 5420, 6100, 6850, 7700, 8640, 9800, 11200, 12600].map((p, i) => ({ x: `W${i + 1}`, current: [910, 1720, 2390, 2980, 3480, 3990, 4520, 5010, 5560, 6180][i] ?? null, previous: p })), alwaysCompare: true }, def('over time', 'Products sold, cumulative', ['Weeks since sale start'], 'Both editions aligned on the sale start.')),
  t('cp-revcum', 'Cumulative revenue to event', 'series', { series: [38, 71, 98, 124, 148, 172, 199, 223, 251, 283, 318, 357].map((p, i) => ({ x: `W${i + 1}`, current: [42, 80, 111, 139, 162, 186, 210, 233, 259, 287][i] ?? null, previous: p })), alwaysCompare: true }, def('over time', 'Gross revenue (€ thousand), cumulative', ['Weeks since sale start'], 'Both editions aligned on the sale start.'), 'line'),
  t('cp-start', 'Sale start days compared', 'table', { columns: ['Day of sale', '2026', '2025', 'Difference'], rows: [['Day 1', 910, 820, '+11%'], ['Day 2', 410, 380, '+8%'], ['Day 3', 260, 250, '+4%'], ['First week', 1720, 1540, '+12%']] }, def('break down', 'Products sold', ['First days after sale start'], 'Counted on the order date, from the sale start of each edition.')),
  sec('cp-s2', 'Who buys, per edition'),
  t('cp-age', 'Unique profiles per age group', 'matrix', { rowLabels: ['2026', '2025'], colLabels: ['18-24', '25-34', '35-44', '45-54', '55+'], values: [[640, 1310, 840, 410, 210], [590, 1180, 790, 370, 190]] }, def('break down', 'People (main buyer)', ['Split by age group and edition'], 'Age at the order date.'), 'stacked'),
  t('cp-gender', 'Unique profiles per gender', 'matrix', { rowLabels: ['2026', '2025'], colLabels: ['Female', 'Male', 'Unknown'], values: [[1690, 1450, 270], [1530, 1360, 230]] }, def('break down', 'People (main buyer)', ['Split by gender and edition'], 'Gender as recorded on the profile.'), 'stacked'),
  t('cp-prov', 'Unique profiles per province', 'category', { rows: [{ label: 'North Holland', value: 1180 }, { label: 'South Holland', value: 820 }, { label: 'Utrecht', value: 540 }, { label: 'North Brabant', value: 390 }, { label: 'Other', value: 480 }] }, def('break down', 'People (main buyer)', ['Summer Festival 2026', 'Split by province'], 'Province from the postcode.')),
  t('cp-ret', 'Returning customers per event', 'category', { rows: [{ label: 'Summer Festival 2026', value: 1280 }, { label: 'Summer Festival 2025', value: 2410 }] }, def('break down', 'People', ['Bought at an earlier edition too'], 'Main buyers with an order for an earlier edition.'), 'column'),

  // Ticketing overlap
  sec('ov-s1', 'Shared buyers'),
  t('ov-a', 'Buyers, Summer Festival 2026', 'single', { value: 3410, previous: null, fmt: 'int' }, def('count', 'People (main buyer)', ['Event = Summer Festival 2026'], 'Distinct main buyers.')),
  t('ov-b', 'Buyers, Summer Festival 2025', 'single', { value: 6920, previous: null, fmt: 'int' }, def('count', 'People (main buyer)', ['Event (overlap) = Summer Festival 2025'], 'Distinct main buyers.')),
  t('ov-both', 'Bought both', 'single', { value: 1280, previous: null, fmt: 'int' }, def('count', 'People', ['Bought at both events'], 'Main buyers present in both events.')),
  t('ov-pct', 'Share of 2026 buyers who also bought 2025', 'single', { value: 37.5, previous: null, fmt: 'pct' }, def('share', 'People', ['Bought both / buyers 2026'], 'Bought both divided by the buyers of the first event.')),
  t('ov-events', 'Event overlap', 'table', { columns: ['Event', 'Overlap with', 'Shared buyers', '% of first event'], rows: [['Summer Festival 2026', 'Summer Festival 2025', 1280, '38%'], ['Summer Festival 2026', 'Winter Nights 2026', 310, '9%'], ['Winter Nights 2026', 'Club Nights 2026', 220, '25%']] }, def('break down', 'People', ['Event and event (overlap)'], 'Precalculated overlap table in Looker today; needs an equivalent on AX.')),
  t('ov-brands', 'Brand overlap', 'table', { columns: ['Brand', 'Overlap with', 'Shared buyers', '% of first brand'], rows: [['Summer Festival', 'Winter Nights', 640, '7%'], ['Summer Festival', 'Club Nights', 1120, '12%'], ['Winter Nights', 'Club Nights', 380, '29%']] }, def('break down', 'People', ['Brand and brand (overlap)'], 'Main buyers who bought at both brands.')),
  t('ov-top', 'Top 10 overlapping events', 'category', { rows: [{ label: 'Summer Festival 2025', value: 1280 }, { label: 'Club Nights, October', value: 540 }, { label: 'Winter Nights 2026', value: 310 }, { label: 'Club Nights, November', value: 290 }, { label: 'Spring Club Night', value: 140 }] }, def('break down', 'People', ['Shared buyers with Summer Festival 2026'], 'Ranked by shared main buyers.')),

  // Activations
  sec('ac-s1', 'Results'),
  t('ac-subs', 'Total submissions', 'single', { value: 18420, previous: 15960, fmt: 'int' }, def('count', 'Submissions', ['Start date in the last 365 days'], 'Every form or contest entry counts once. Counted on the submission date.')),
  t('ac-newprof', 'Total new profiles', 'single', { value: 6210, previous: 5480, fmt: 'int' }, def('count', 'People', ['Created by an activation'], 'Profiles first created through an activation, counted on the creation date.')),
  t('ac-newopt', 'Total new opt-ins', 'single', { value: 8940, previous: 7720, fmt: 'int' }, def('count', 'Opt-ins', ['Given in an activation'], 'Opt-ins given in an activation, counted on the opt-in date.')),
  t('ac-per', 'Total submissions per activation', 'table', { columns: ['Activation', 'Type', 'Submissions', 'New profiles', 'New opt-ins'], rows: [['Line-up contest', 'Contest', 9840, 3910, 5120], ['Early bird form', 'Form', 5210, 1340, 2280], ['Newsletter pop-up', 'Pop-up', 3370, 960, 1540]] }, def('break down', 'Submissions', ['One row per activation'], 'Same definitions as the key figures.')),
  t('ac-type', 'Results per activation type', 'category', { rows: [{ label: 'Contest', value: 9840 }, { label: 'Form', value: 5210 }, { label: 'Pop-up', value: 3370 }] }, def('break down', 'Submissions', ['Split by activation type'], 'Type set when the activation was created.'), 'column'),
  t('ac-time', 'Activations over time', 'series', { series: series([620, 540, 910, 1240, 2980, 3410, 2120, 1360, 1080, 1290, 1540, 1330], [510, 480, 820, 1110, 2510, 2960, 1980, 1210, 960, 1140, 1290, 990]) }, def('over time', 'Submissions', ['Split by submission month'], 'Counted on the submission date.')),
  t('ac-aud', 'Unique profiles per audience', 'table', { columns: ['Audience', 'Profiles from activations'], rows: [['Newsletter opt-in', 5120], ['Returning buyers 2025', 1340], ['VIP list (Brevo)', 90]] }, def('break down', 'People', ['One row per audience'], 'Audience membership today.')),

  // Summary ticketing report
  sec('sm-s1', 'Summer Festival 2025: the report'),
  t('sm-rev', 'Total gross revenue', 'single', { value: 581300, previous: 534800, fmt: 'eur' }, def('sum', 'Gross revenue', ['Event = Summer Festival 2025'], 'Against the 2024 edition.')),
  t('sm-sold', 'Total products sold', 'single', { value: 12600, previous: 11870, fmt: 'int' }, def('count', 'Products', ['Event = Summer Festival 2025'], 'Against the 2024 edition.')),
  t('sm-prof', 'Total unique profiles', 'single', { value: 6920, previous: 6510, fmt: 'int' }, def('count', 'People (main buyer)', ['Event = Summer Festival 2025'], 'Distinct main buyers.')),
  t('sm-scan', 'General scan results', 'single', { value: 89, previous: 87, fmt: 'pct' }, def('share', 'Tickets scanned', ['Event = Summer Festival 2025'], 'Tickets with a valid scan divided by tickets sold. Scans are events with a date, so editions can be compared.')),
  t('sm-perday', 'Products sold per day', 'series', { series: days([310, 280, 240, 410, 620, 890, 1240, 980, 760, 540, 470, 820], [280, 260, 230, 380, 560, 810, 1110, 900, 700, 510, 430, 760]) }, def('over time', 'Products sold', ['Last 12 days before the event'], 'Counted on the order date.'), 'column'),
  t('sm-type', 'Products sold per product type', 'category', { rows: [{ label: 'Weekend ticket', value: 5120 }, { label: 'Day ticket', value: 4380 }, { label: 'Camping', value: 1720 }, { label: 'VIP', value: 690 }, { label: 'Parking', value: 690 }] }, def('break down', 'Products', ['Split by product type'], 'Product type from the ticketing system.')),
  t('sm-retaud', 'Returning customers per audience', 'category', { rows: [{ label: 'Newsletter opt-in', value: 1840 }, { label: 'Festival club members', value: 620 }, { label: 'VIP list (Brevo)', value: 140 }] }, def('break down', 'People', ['Bought at an earlier edition too', 'Split by audience'], 'Audience membership today.')),
  t('sm-statage', 'Statistics per age group', 'table', { columns: ['Age group', 'Profiles', 'Products', 'Revenue per profile (€)'], rows: [['18-24', 1290, 2510, 72], ['25-34', 2480, 4720, 89], ['35-44', 1610, 3110, 92], ['45+', 1540, 2260, 81]] }, def('break down', 'People and products', ['One row per age group'], 'Age at the order date.')),
];

export const LOOKER_TILES = Object.fromEntries(L.map((x) => [x.id, x]));
const ids = (p) => L.filter((x) => x.id.startsWith(`${p}-`)).map((x) => x.id);

export const LOOKER_READY_MADE = [
  { id: 'fanbase', family: 'Audience', name: 'Fanbase', clients: 70, desc: 'Who your fans are and whether your reachable base grows: profiles, opt-ins, data completeness, age, gender, city, audiences',
    tiles: ids('fb'), filters: [F.audience, F.ageGroup, F.gender, F.event, F.brand, F.productType, F.subscription, F.activation], looker: true, lookerTiles: 40 },
  { id: 'activations', family: 'Audience', name: 'Activations', clients: 23, desc: 'What activations (contests, forms) brought in: submissions, new profiles, new opt-ins',
    tiles: ids('ac'), filters: [F.startDate, F.activation, F.activationType, F.audience, F.live], looker: true, lookerTiles: 13 },
  { id: 'ticketing', family: 'Event ticketing', name: 'Ticketing', clients: 59, desc: 'Ticket sales, revenue and attendance (scans) per event, product and audience, and who the buyers are',
    tiles: ids('tk'), filters: [F.orderDate, F.event, F.edition, F.brand, F.season, F.productType, F.classification, F.section, F.mainBuyer, F.personalised, F.country, F.audience, F.paid, F.salesPoint, F.eventDate], looker: true, lookerTiles: 45 },
  { id: 'live', family: 'Event ticketing', name: 'Live ticketing', clients: 40, desc: 'Events on sale now, day by day and cumulative to the event, to act before the event',
    tiles: ids('lv'), filters: [F.live, F.orderDate, F.event, F.edition, F.brand, F.productType, F.mainBuyer, F.audience, F.salesPoint, F.paid], looker: true, lookerTiles: 26, defaultCompare: 'prev' },
  { id: 'compare', family: 'Event ticketing', name: 'Comparative ticketing', clients: 35, desc: 'An event, edition, season or year against another: sales curve to event day, buyers by age, gender, region',
    tiles: ids('cp'), filters: [F.compareBy, F.event, F.brand, F.orderYear, F.edition, F.season, F.productType, F.salesPoint, F.paid, F.audience], looker: true, lookerTiles: 37, defaultCompare: 'prev' },
  { id: 'overlap', family: 'Event ticketing', name: 'Ticketing overlap', clients: 24, desc: 'How many buyers two events, brands, seasons or years share, to target cross-selling',
    tiles: ids('ov'), filters: [F.event, F.eventOverlap, F.brand, F.brandOverlap, F.season, F.audience], looker: true, lookerTiles: 13 },
  { id: 'summary', family: 'Event ticketing', name: 'Summary ticketing report', clients: 22, desc: 'A past event in one report: sales, revenue, scans, returning buyers, audience profile',
    tiles: ids('sm'), filters: [F.event, F.edition, F.season, F.productType, F.classification, F.mainBuyer, F.personalised, F.salesPoint, F.paid], looker: true, lookerTiles: 33, defaultCompare: 'prev' },
];

/* Filters for dashboards a user builds: the general set. */
export const DEFAULT_FILTERS = [F.event, F.orderDate, F.audience, F.paid];
