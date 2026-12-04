'use client';

import { useEffect, useState } from 'react';

// TEMPORARY: Christmas decoration. Remove this file, its usage in Dashborad.tsx
// and the "snow" block in globals.css after the holidays.
const FLAKES = 60;
const SNOW_SECONDS = 45;

export default function Snow() {
    const [fading, setFading] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setDone(true);
            return;
        }
        const fade = setTimeout(() => setFading(true), SNOW_SECONDS * 1000);
        const stop = setTimeout(() => setDone(true), (SNOW_SECONDS + 3) * 1000);
        return () => {
            clearTimeout(fade);
            clearTimeout(stop);
        };
    }, []);

    if (done) return null;

    return (
        <div aria-hidden="true" className={`snow ${fading ? 'snow-fading' : ''}`}>
            {Array.from({ length: FLAKES }, (_, i) => (
                <span
                    key={i}
                    className="snowflake"
                    style={{
                        left: `${(i * 37) % 100}%`,
                        width: `${3 + (i % 4) * 2}px`,
                        height: `${3 + (i % 4) * 2}px`,
                        opacity: 0.5 + (i % 5) * 0.1,
                        animationDuration: `${7 + (i % 7)}s, ${2 + (i % 3)}s`,
                        animationDelay: `-${(i * 13) % 12}s, -${i % 3}s`,
                    }}
                />
            ))}
        </div>
    );
}
