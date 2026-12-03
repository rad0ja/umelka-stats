'use client';

import { useCallback, useEffect, useState } from 'react';

// Temporary easter egg: replaces one player's stats with random goat photos.
// Photos come from the Wikimedia Commons search API (CORS-enabled, no key needed).
const GOAT_COUNT = 6;
const API =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=goat%20filetype:bitmap' +
    '&gsrnamespace=6&gsrlimit=50&prop=imageinfo&iiprop=url&iiurlwidth=500&format=json&origin=*';

async function fetchGoats(): Promise<string[]> {
    const offset = Math.floor(Math.random() * 400);
    const res = await fetch(`${API}&gsroffset=${offset}`);
    const data = await res.json();
    const urls: string[] = Object.values<any>(data?.query?.pages ?? {})
        .map(p => p.imageinfo?.[0]?.thumburl)
        .filter(Boolean);
    return urls.sort(() => Math.random() - 0.5).slice(0, GOAT_COUNT);
}

export default function GoatEasterEgg({ name }: { name: string }) {
    const [urls, setUrls] = useState<string[] | null>(null);
    const [broken, setBroken] = useState<Record<string, boolean>>({});

    const load = useCallback(async () => {
        setUrls(null);
        setBroken({});
        try {
            setUrls(await fetchGoats());
        } catch {
            setUrls([]);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Always render GOAT_COUNT tiles; missing or broken photos become a 🐐 emoji
    const tiles = Array.from({ length: GOAT_COUNT }, (_, i) => urls?.[i]);

    return (
        <div className="panel p-4 text-center">
            <h1 className="font-display text-3xl font-bold mb-1">🐐 {name} 🐐</h1>
            <p className="text-muted mb-4">Stats unavailable. Only goats were found.</p>
            <div className="grid grid-cols-2 gap-3">
                {tiles.map((url, i) => (
                    url && !broken[url] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            key={url}
                            src={url}
                            alt="A goat"
                            loading="lazy"
                            className="w-full aspect-[4/3] object-cover rounded-lg"
                            onError={() => setBroken(b => ({ ...b, [url]: true }))}
                        />
                    ) : (
                        <div key={`emoji-${i}`} className="aspect-[4/3] flex items-center justify-center text-6xl rounded-lg bg-black/5 dark:bg-white/10">🐐</div>
                    )
                ))}
            </div>
            <button
                type="button"
                onClick={load}
                className="mt-4 px-4 py-2 rounded-lg bg-pitch text-white font-medium"
            >
                More goats 🐐
            </button>
        </div>
    );
}
