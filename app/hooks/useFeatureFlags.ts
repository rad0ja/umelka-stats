'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_FLAGS, getFeatureFlags, subscribeFeatureFlags, FeatureFlags } from '@/app/utils/featureFlags';

export function useFeatureFlags(): FeatureFlags {
    return useSyncExternalStore(subscribeFeatureFlags, getFeatureFlags, () => DEFAULT_FLAGS);
}

// Components that show masked names/numbers call this so they re-render when the flag changes
export const useStatsHidden = () => useFeatureFlags().hiddenStats;
