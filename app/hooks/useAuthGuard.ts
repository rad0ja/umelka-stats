'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export function useAuthGuard() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        console.log("🔍 Fetching useAuth");
        const checkUser = async () => {
            const { data, error } = await supabase.auth.getUser();
            if (error || !data.user) {
                // Remember where the user was going (query included, e.g. a board draft link) so the login page can send them back
                router.push(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
            } else {
                setUser(data.user);
            }
            setLoading(false);
        };

        checkUser();
    }, [router, pathname]);

    return { user, loading };
}
