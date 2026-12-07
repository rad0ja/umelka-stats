import { supabase } from "@/lib/supabase";

// Feature flags live in the `feature_flags` table and are flipped from /admin.
// This is a tiny module-level store (not React state) so plain helpers like
// `maskName` can read the current value; components subscribe via `useFeatureFlags`.

export type FeatureFlags = {
    hiddenStats: boolean;
    winterTheme: boolean;
    goatEgg: boolean;
    goatPlayerId: string | null;
    /** false until the first successful fetch */
    loaded: boolean;
};

// Fail closed: until flags load (or if loading fails) stats stay hidden so real standings never flash,
// and the decorative flags stay off.
export const DEFAULT_FLAGS: FeatureFlags = {
    hiddenStats: true,
    winterTheme: false,
    goatEgg: false,
    goatPlayerId: null,
    loaded: false,
};

type FlagRow = { key: string; enabled: boolean; config: Record<string, unknown> | null };

let current: FeatureFlags = DEFAULT_FLAGS;
const listeners = new Set<() => void>();

export const getFeatureFlags = () => current;

export function subscribeFeatureFlags(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

function fromRows(rows: FlagRow[]): FeatureFlags {
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const playerId = byKey.get('goat_egg')?.config?.playerId;
    return {
        // A missing row keeps the fail-closed default for that flag
        hiddenStats: byKey.get('hidden_stats')?.enabled ?? DEFAULT_FLAGS.hiddenStats,
        winterTheme: byKey.get('winter_theme')?.enabled ?? DEFAULT_FLAGS.winterTheme,
        goatEgg: byKey.get('goat_egg')?.enabled ?? DEFAULT_FLAGS.goatEgg,
        goatPlayerId: typeof playerId === 'string' && playerId ? playerId : null,
        loaded: true,
    };
}

export async function refreshFeatureFlags() {
    const { data, error } = await supabase.from('feature_flags').select('key, enabled, config');
    if (error) {
        console.error('Failed to load feature flags:', error);
        return; // keep whatever we had (defaults on first load)
    }
    const next = fromRows((data ?? []) as FlagRow[]);
    const same = (Object.keys(next) as (keyof FeatureFlags)[]).every((k) => next[k] === current[k]);
    if (same) return;
    current = next;
    listeners.forEach((l) => l());
}
