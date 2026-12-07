'use client';

import { useEffect } from 'react';
import { refreshFeatureFlags } from '@/app/utils/featureFlags';

// Loads the feature flags on mount and again whenever the tab/PWA comes back to the foreground,
// so a toggle from /admin reaches already-open apps without a reload.
export default function FlagsProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        refreshFeatureFlags();
        const onVisible = () => {
            if (document.visibilityState === 'visible') refreshFeatureFlags();
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, []);

    return <>{children}</>;
}
