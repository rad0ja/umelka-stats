// Shared between the /api/analytics route (server) and the App traffic panel (browser).
// No 'use client' here: the route imports it too.

// Vercel's Hobby plan only serves the latest 31 days and rejects longer requests with a 400,
// so 30 days is the ceiling. Add a longer range here (and nowhere else) after a plan upgrade.
export const TRAFFIC_RANGES = {
    '24h': { label: '24h', granularity: 'hour' },
    '7d': { label: '7d', granularity: 'day', days: 7 },
    '30d': { label: '30d', granularity: 'day', days: 30 },
} as const;

export type TrafficRange = keyof typeof TRAFFIC_RANGES;
export const DEFAULT_TRAFFIC_RANGE: TrafficRange = '30d';

export const isTrafficRange = (value: unknown): value is TrafficRange =>
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(TRAFFIC_RANGES, value);

export type TrafficCounts = { visitors: number; pageviews: number };

export type AppTraffic = {
    range: TrafficRange;
    totals: TrafficCounts;
    // One entry per hour (24h) or per day (7d/30d); `t` is the bucket start as an ISO UTC timestamp
    series: (TrafficCounts & { t: string })[];
    // Top routes, plus an "Others" entry when there are more
    pages: (TrafficCounts & { route: string })[];
    devices: (TrafficCounts & { device: string })[];
};

export type AppTrafficErrorCode = 'unauthorized' | 'bad_range' | 'not_configured' | 'token_invalid' | 'upstream';
export type AppTrafficError = { error: AppTrafficErrorCode; message: string };

// Friendly names for Next.js route patterns; anything missing shows its raw path
export const ROUTE_LABELS: Record<string, string> = {
    '/': 'Dashboard',
    '/stats': 'League tables',
    '/players/[id]': 'Player profiles',
    '/matches': 'All matches',
    '/summary': 'Season summary',
    '/summary/pairs': 'Pairs table',
    '/teams': 'Suggest teams',
    '/add-match': 'Add match',
    '/players-manager': 'Players manager',
    '/login': 'Login',
    '/admin': 'Admin console',
    Others: 'Other pages',
};
