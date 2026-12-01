/**
 * ArenaPulse studio — mock data.
 * Usage is counted in requests (one prompt sent to ArenaPulse = one request),
 * split by the tool it was made from. "Today" is pinned so the mock is stable.
 */

export const TODAY = new Date(2026, 9, 30); // 30 Oct 2026

export const PACKAGES = [
  { id: 'starter',    name: 'Starter',    limit: 1000 },
  { id: 'pro',        name: 'Pro',        limit: 5000 },
  { id: 'enterprise', name: 'Enterprise', limit: 20000 },
];

export const PLAN = {
  packageId: 'pro',
  renewsOn: new Date(2026, 10, 1), // monthly quota resets on the 1st
};

export const TOOLS = [
  {
    id: 'segmentation',
    name: 'Segmentation engine',
    description: 'Describe an audience in plain words and ArenaPulse builds the segment filters for you.',
    link: '/contacts',
    color: '#2575FC',
    enabled: true,
  },
  {
    id: 'report',
    name: 'Report engine',
    description: 'Ask a question about your sales, campaigns or contacts and get a ready-made report.',
    link: '/insights',
    color: '#8B5CF6',
    enabled: true,
  },
  {
    id: 'workflow',
    name: 'Workflow engine',
    description: 'Turn a goal into an automated journey: triggers, waits and messages.',
    link: null,
    color: '#94A3B8',
    enabled: false,
  },
];

// Deterministic pseudo-random so the chart doesn't move between renders.
function rand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// Last 60 days of usage, oldest first.
export const DAILY_USAGE = Array.from({ length: 60 }, (_, i) => {
  const d = new Date(TODAY);
  d.setDate(TODAY.getDate() - (59 - i));
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  const ramp = 0.75 + i / 160; // adoption grows over the period
  const base = weekend ? 0.35 : 1;
  return {
    date: d,
    segmentation: Math.round((65 + rand(i) * 50) * base * ramp),
    report: Math.round((30 + rand(i + 100) * 32) * base * ramp),
  };
});
