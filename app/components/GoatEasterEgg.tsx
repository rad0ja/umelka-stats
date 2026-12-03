'use client';

import { useState } from 'react';

// Temporary easter egg: replaces one player's stats with random goat photos.
const GOAT_COUNT = 6;

export default function GoatEasterEgg({ name }: { name: string }) {
    // Bumping the seed gives a fresh set of goats
    const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000));
    const [broken, setBroken] = useState<Record<number, boolean>>({});

    return (
        <div className="panel p-4 text-center">
            <h1 className="font-display text-3xl font-bold mb-1">🐐 {name} 🐐</h1>
            <p className="text-muted mb-4">Stats unavailable. Only goats were found.</p>
            <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: GOAT_COUNT }, (_, i) => (
                    broken[i] ? (
                        <div key={i} className="aspect-[4/3] flex items-center justify-center text-6xl rounded-lg bg-black/5 dark:bg-white/10">🐐</div>
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            key={`${seed}-${i}`}
                            src={`https://loremflickr.com/400/300/goat?lock=${seed + i}`}
                            alt="A goat"
                            loading="lazy"
                            className="w-full aspect-[4/3] object-cover rounded-lg"
                            onError={() => setBroken(b => ({ ...b, [i]: true }))}
                        />
                    )
                ))}
            </div>
            <button
                type="button"
                onClick={() => { setSeed(s => s + GOAT_COUNT); setBroken({}); }}
                className="mt-4 px-4 py-2 rounded-lg bg-pitch text-white font-medium"
            >
                More goats 🐐
            </button>
        </div>
    );
}
