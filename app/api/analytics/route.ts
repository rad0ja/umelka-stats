// App traffic for the admin console, read from the Vercel Web Analytics API.
//
// The Vercel token (VERCEL_ANALYTICS_TOKEN, server-only) can do anything the team can,
// so it must never reach the browser: the admin page calls this route instead.
// Callers must send their Supabase access token; any logged-in user may read
// (same rule as the rest of the admin console). Only fixed queries over fixed ranges are run.

import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
    TRAFFIC_RANGES,
    isTrafficRange,
    type AppTraffic,
    type AppTrafficError,
    type AppTrafficErrorCode,
    type TrafficCounts,
    type TrafficRange,
} from '@/app/utils/appTraffic';

export const dynamic = 'force-dynamic';

// Not secrets: useless without a token
const PROJECT_ID = 'prj_OKcmDhc2PHspE0W4solJ6jAxIsjq'; // umelka-stats
const TEAM_ID = 'team_VfJ4krT6kn1XjPkZzoznvmR4'; // rad0jas-projects
const API = 'https://api.vercel.com/v1/query/web-analytics/visits';
const TOP_PAGES = 8;

class TrafficError extends Error {
    constructor(public code: AppTrafficErrorCode, message: string, public status: number) {
        super(message);
    }
}

const fail = (code: AppTrafficErrorCode, message: string, status: number) =>
    NextResponse.json<AppTrafficError>({ error: code, message }, { status });

// 24h: the last 24 full hours plus the current one. 7d/30d: today plus the previous days,
// starting at UTC midnight so 30d stays inside the plan's 31-day window.
function timeWindow(range: TrafficRange): { since: string; until: string } {
    const now = new Date();
    const config = TRAFFIC_RANGES[range];
    const since = new Date(now);
    if (config.granularity === 'hour') {
        since.setUTCMinutes(0, 0, 0);
        since.setUTCHours(since.getUTCHours() - 24);
    } else {
        since.setUTCHours(0, 0, 0, 0);
        since.setUTCDate(since.getUTCDate() - (config.days - 1));
    }
    return { since: since.toISOString(), until: now.toISOString() };
}

async function query<T>(token: string, endpoint: 'count' | 'aggregate', params: Record<string, string>): Promise<T> {
    const url = new URL(`${API}/${endpoint}`);
    url.search = new URLSearchParams({ projectId: PROJECT_ID, teamId: TEAM_ID, ...params }).toString();
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (res.status === 401 || res.status === 403) {
        throw new TrafficError('token_invalid', 'Analytics token expired or invalid — create a new one in Vercel.', 502);
    }
    if (!res.ok) {
        const body = await res.json().catch(() => null);
        const detail = body?.error?.message ?? `HTTP ${res.status}`;
        throw new TrafficError('upstream', `Vercel Web Analytics request failed: ${detail}`, 502);
    }
    return (await res.json()).data as T;
}

const counts = (row: Partial<TrafficCounts>): TrafficCounts => ({
    visitors: row.visitors ?? 0,
    pageviews: row.pageviews ?? 0,
});

export async function GET(request: NextRequest) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const accessToken = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!supabaseUrl || !supabaseKey || !accessToken) return fail('unauthorized', 'Not logged in.', 401);

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) return fail('unauthorized', 'Not logged in.', 401);

    const range = request.nextUrl.searchParams.get('range');
    if (!isTrafficRange(range)) return fail('bad_range', `Unknown range "${range}".`, 400);

    const vercelToken = process.env.VERCEL_ANALYTICS_TOKEN;
    if (!vercelToken) {
        return fail(
            'not_configured',
            "App traffic isn't set up: add VERCEL_ANALYTICS_TOKEN to the Vercel project (Production) and redeploy.",
            503,
        );
    }

    const { since, until } = timeWindow(range);
    const span = { since, until };
    try {
        const [totals, series, pages, devices] = await Promise.all([
            query<TrafficCounts>(vercelToken, 'count', span),
            query<(TrafficCounts & { timestamp: string })[]>(vercelToken, 'aggregate', {
                ...span,
                by: TRAFFIC_RANGES[range].granularity,
                limit: '100',
            }),
            query<(TrafficCounts & { route: string })[]>(vercelToken, 'aggregate', {
                ...span,
                by: 'route',
                limit: String(TOP_PAGES),
            }),
            query<(TrafficCounts & { deviceType: string })[]>(vercelToken, 'aggregate', { ...span, by: 'deviceType' }),
        ]);

        return NextResponse.json<AppTraffic>({
            range,
            totals: counts(totals),
            series: series.map((row) => ({ t: row.timestamp, ...counts(row) })),
            pages: pages.map((row) => ({ route: row.route, ...counts(row) })),
            devices: devices.map((row) => ({ device: row.deviceType, ...counts(row) })),
        });
    } catch (err) {
        if (err instanceof TrafficError) return fail(err.code, err.message, err.status);
        console.error('App traffic request failed', err);
        return fail('upstream', 'Vercel Web Analytics request failed.', 502);
    }
}
