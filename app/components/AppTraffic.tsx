'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/lib/supabase';
import {
    DEFAULT_TRAFFIC_RANGE,
    ROUTE_LABELS,
    TRAFFIC_RANGES,
    type AppTraffic as AppTrafficData,
    type AppTrafficError,
    type TrafficRange,
} from '@/app/utils/appTraffic';

const BAR_COLOR = '#1f9d63';

const DEVICE_LABELS: Record<string, string> = { mobile: '📱 Mobile', desktop: '💻 Desktop', tablet: '📟 Tablet' };

// Bucket timestamps come in UTC; the browser shows them in local time
const formatTick = (iso: string, hourly: boolean) => {
    const d = new Date(iso);
    return hourly
        ? d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' });
};

const formatTooltipLabel = (iso: string, hourly: boolean) => {
    const d = new Date(iso);
    return hourly
        ? d.toLocaleString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });
};

async function fetchTraffic(range: TrafficRange): Promise<AppTrafficData> {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(`/api/analytics?range=${range}`, {
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ''}` },
        cache: 'no-store',
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error((body as AppTrafficError | null)?.message ?? `Request failed (HTTP ${res.status})`);
    return body as AppTrafficData;
}

export default function AppTraffic() {
    const [range, setRange] = useState<TrafficRange>(DEFAULT_TRAFFIC_RANGE);
    const [traffic, setTraffic] = useState<AppTrafficData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Loads on mount and on range change only: traffic doesn't change minute to minute
    useEffect(() => {
        let ignore = false;
        setLoading(true);
        setError('');
        fetchTraffic(range)
            .then((data) => !ignore && setTraffic(data))
            .catch((err: Error) => !ignore && setError(err.message))
            .finally(() => !ignore && setLoading(false));
        return () => {
            ignore = true;
        };
    }, [range]);

    const hourly = TRAFFIC_RANGES[range].granularity === 'hour';
    const shown = traffic?.range === range ? traffic : null;
    const deviceVisitors = shown?.devices.reduce((sum, d) => sum + d.visitors, 0) ?? 0;

    return (
        <section className="mt-8" aria-busy={loading}>
            <div className="flex items-center justify-between gap-4 mb-3">
                <h2 className="font-display text-3xl font-extrabold italic">📈 App traffic</h2>
                <div className="flex gap-1" role="group" aria-label="Time range">
                    {(Object.keys(TRAFFIC_RANGES) as TrafficRange[]).map((key) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={range === key}
                            onClick={() => setRange(key)}
                            className={`px-3 py-1 rounded-full text-sm font-semibold border transition-colors ${
                                range === key ? 'bg-pitch text-white border-pitch' : 'border-line text-muted hover:text-foreground'
                            }`}
                        >
                            {TRAFFIC_RANGES[key].label}
                        </button>
                    ))}
                </div>
            </div>

            {error ? (
                <p role="alert" className="panel p-4 text-sm text-red-600">{error}</p>
            ) : !shown ? (
                <p className="panel p-4 text-sm text-muted">Loading app traffic…</p>
            ) : (
                <div className={`space-y-4 transition-opacity ${loading ? 'opacity-50' : ''}`}>
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { label: 'Visitors', value: shown.totals.visitors },
                            { label: 'Pageviews', value: shown.totals.pageviews },
                        ].map(({ label, value }) => (
                            <div key={label} className="panel p-4">
                                <div className="text-sm text-muted">{label}</div>
                                <div className="num text-4xl">{value}</div>
                            </div>
                        ))}
                    </div>

                    <div className="panel p-4">
                        <h3 className="font-display text-lg font-bold mb-2">
                            {hourly ? 'Pageviews per hour' : 'Pageviews per day'}
                        </h3>
                        <div className="h-48 text-muted">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={shown.series} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                                    <XAxis
                                        dataKey="t"
                                        tickFormatter={(t: string) => formatTick(t, hourly)}
                                        tick={{ fontSize: 11, fill: 'currentColor' }}
                                        tickLine={false}
                                        axisLine={false}
                                        minTickGap={12}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tick={{ fontSize: 11, fill: 'currentColor' }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'currentColor', fillOpacity: 0.1 }}
                                        content={({ active, payload }) => {
                                            const point = payload?.[0]?.payload as AppTrafficData['series'][number] | undefined;
                                            if (!active || !point) return null;
                                            return (
                                                <div className="panel px-3 py-2 text-sm text-foreground shadow">
                                                    <div className="font-semibold">{formatTooltipLabel(point.t, hourly)}</div>
                                                    <div>{point.pageviews} pageviews · {point.visitors} visitors</div>
                                                </div>
                                            );
                                        }}
                                    />
                                    <Bar dataKey="pageviews" fill={BAR_COLOR} radius={[3, 3, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        <div className="panel p-4">
                            <h3 className="font-display text-lg font-bold mb-2">Top pages</h3>
                            {shown.pages.length === 0 ? (
                                <p className="text-sm text-muted">No visits yet.</p>
                            ) : (
                                <ul className="space-y-1 text-sm">
                                    {shown.pages.map((p) => (
                                        <li key={p.route} className="flex justify-between gap-2">
                                            <span className="truncate" title={p.route}>{ROUTE_LABELS[p.route] ?? p.route}</span>
                                            <span className="num">{p.pageviews}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="panel p-4">
                            <h3 className="font-display text-lg font-bold mb-2">Devices</h3>
                            {deviceVisitors === 0 ? (
                                <p className="text-sm text-muted">No visits yet.</p>
                            ) : (
                                <ul className="space-y-1 text-sm">
                                    {shown.devices.map((d) => (
                                        <li key={d.device} className="flex justify-between gap-2">
                                            <span>{DEVICE_LABELS[d.device] ?? d.device}</span>
                                            <span className="num">{Math.round((d.visitors / deviceVisitors) * 100)} %</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <p className="mt-2 text-xs text-muted">
                Production only · share of visitors per device · Vercel data can lag a few minutes.
            </p>
        </section>
    );
}
