// TEMPORARY: Christmas decoration, replaces the pitch lines in MatchSummary.
// Remove this file, its usage in MatchSummary.tsx and the "winter-scene" block
// in globals.css after the holidays.
const TREES = [
    { x: 30, h: 70 }, { x: 70, h: 52 }, { x: 330, h: 58 }, { x: 372, h: 76 },
];
const STARS = [[60, 22], [120, 40], [180, 14], [250, 30], [300, 18], [350, 44], [100, 10], [220, 50]];
const LIGHTS = ['#ef4444', '#facc15', '#3b82f6', '#f472b6'];

export default function WinterScene() {
    return (
        <svg aria-hidden className="absolute inset-0 w-full h-full" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice">
            <defs>
                <linearGradient id="winter-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#0b1d3a" />
                    <stop offset="1" stopColor="#1e3a5f" />
                </linearGradient>
            </defs>
            <rect x="-400" y="-400" width="1200" height="800" fill="url(#winter-sky)" />
            {STARS.map(([x, y], i) => (
                <circle key={i} className="winter-star" cx={x} cy={y} r={i % 2 ? 1.2 : 1.8} fill="#fff" style={{ animationDelay: `${i * 0.4}s` }} />
            ))}
            <circle cx="338" cy="30" r="13" fill="#fef9c3" opacity="0.9" />
            <circle cx="343" cy="27" r="12" fill="#1e3a5f" />
            {TREES.map(({ x, h }, i) => (
                <g key={i}>
                    <rect x={x - 3} y={150 - 6} width="6" height="10" fill="#4b2e1a" />
                    <polygon points={`${x},${150 - h} ${x - h * 0.38},${150 - 6} ${x + h * 0.38},${150 - 6}`} fill="#14532d" />
                    <polygon points={`${x},${150 - h} ${x - h * 0.16},${150 - h * 0.62} ${x + h * 0.16},${150 - h * 0.62}`} fill="#fff" opacity="0.9" />
                    {[0.3, 0.5, 0.7].map((f, j) => (
                        <circle
                            key={j}
                            className="winter-star"
                            cx={x + (j - 1) * h * 0.12}
                            cy={150 - h * (1 - f) - 4}
                            r="2"
                            fill={LIGHTS[(i + j) % LIGHTS.length]}
                            style={{ animationDelay: `${(i + j) * 0.35}s` }}
                        />
                    ))}
                </g>
            ))}
            <path d="M0 140 Q 100 122 200 138 T 400 130 V160 H0 Z" fill="#e8f1f8" />
            <path d="M0 150 Q 120 138 220 150 T 400 146 V160 H0 Z" fill="#fff" />
        </svg>
    );
}
