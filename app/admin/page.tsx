'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthGuard } from '@/app/hooks/useAuthGuard';
import { useFeatureFlags } from '@/app/hooks/useFeatureFlags';
import { refreshFeatureFlags } from '@/app/utils/featureFlags';
import AppTraffic from '@/app/components/AppTraffic';

type PlayerOption = { id: string; name: string };

const FLAGS = [
    { key: 'hidden_stats', title: '🤫 Hidden stats', hint: 'Scrambles names and numbers until the season finale.' },
    { key: 'winter_theme', title: '🎄 Winter theme', hint: 'Snow, Christmas lights, winter banner and festive goal icons.' },
    { key: 'goat_egg', title: '🐐 Goat easter egg', hint: "Replaces one player's profile with goat photos." },
] as const;

type FlagKey = (typeof FLAGS)[number]['key'];

export default function AdminPage() {
    const { user, loading: authLoading } = useAuthGuard();
    const flags = useFeatureFlags();
    const [players, setPlayers] = useState<PlayerOption[]>([]);
    const [busyKey, setBusyKey] = useState<string | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!user) return;
        refreshFeatureFlags();
        supabase.from('players').select('id, name').order('name').then(({ data }) => setPlayers(data ?? []));
    }, [user]);

    if (authLoading || !user) return <div className="p-10 text-center text-muted">Checking login…</div>;

    const enabledOf = (key: FlagKey) =>
        key === 'hidden_stats' ? flags.hiddenStats : key === 'winter_theme' ? flags.winterTheme : flags.goatEgg;

    // RLS rejects writes from logged-out clients by returning zero rows, not an error, so check the row count
    const save = async (key: FlagKey, patch: { enabled?: boolean; config?: Record<string, unknown> }) => {
        setBusyKey(key);
        setError('');
        const { data, error: err } = await supabase
            .from('feature_flags')
            .update({ ...patch, updated_at: new Date().toISOString() })
            .eq('key', key)
            .select('key');
        if (err) setError(err.message);
        else if (!data?.length) setError(`Could not update "${key}" (not logged in, or the flag row is missing).`);
        await refreshFeatureFlags();
        setBusyKey(null);
    };

    return (
        <div className="max-w-2xl mx-auto px-4 py-6">
            <h1 className="font-display text-4xl font-extrabold italic mb-1">Admin console</h1>
            <p className="text-sm text-muted mb-4">Changes apply to everyone the next time they open or return to the app.</p>
            {!flags.loaded && <p className="text-sm text-muted mb-4">Loading current values…</p>}
            {error && <p role="alert" className="text-sm text-red-600 mb-4">{error}</p>}

            <ul className="panel divide-y divide-line">
                {FLAGS.map(({ key, title, hint }) => {
                    const enabled = enabledOf(key);
                    const busy = busyKey === key;
                    return (
                        <li key={key} className="p-4">
                            <div className="flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <h2 className="font-display text-xl font-bold">{title}</h2>
                                    <p className="text-sm text-muted">{hint}</p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={enabled}
                                    aria-label={title}
                                    disabled={busy || !flags.loaded}
                                    onClick={() => save(key, { enabled: !enabled })}
                                    className={`relative shrink-0 w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${enabled ? 'bg-pitch' : 'bg-zinc-400'}`}
                                >
                                    <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : ''}`} />
                                </button>
                            </div>

                            {key === 'goat_egg' && (
                                <label className="block mt-3 text-sm">
                                    <span className="text-muted">Player who gets the goats</span>
                                    <select
                                        className="mt-1 block w-full border border-line rounded p-2 bg-transparent"
                                        value={flags.goatPlayerId ?? ''}
                                        disabled={busy || !flags.loaded}
                                        onChange={(e) => save('goat_egg', { config: { playerId: e.target.value || null } })}
                                    >
                                        <option value="">— nobody —</option>
                                        {players.map((p) => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                    {enabled && !flags.goatPlayerId && (
                                        <span className="block mt-1 text-amber-600">Enabled, but no player chosen yet.</span>
                                    )}
                                </label>
                            )}
                        </li>
                    );
                })}
            </ul>

            <AppTraffic />
        </div>
    );
}
