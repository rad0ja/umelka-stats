'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const router = useRouter();

    const handleLogin = async () => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) alert(error.message);
        else {
            // Only follow same-site paths (not "//host" or "/\host"), otherwise default to add-match
            const next = new URLSearchParams(window.location.search).get('next');
            const isLocalPath = !!next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\');
            router.push(isLocalPath ? next : '/add-match');
        }
    };

    return (
        <div className="max-w-md mx-auto p-6">
            <h1 className="text-xl font-bold mb-4">Login</h1>
            <input
                type="email"
                placeholder="Email"
                className="border p-2 w-full mb-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
            <input
                type="password"
                placeholder="Password"
                className="border p-2 w-full mb-4"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <button onClick={handleLogin} className="bg-blue-600 text-white px-4 py-2 rounded">
                Login
            </button>
        </div>
    );
}
