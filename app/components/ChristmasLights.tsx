// TEMPORARY: Christmas decoration. Remove this file, its usage in Dashborad.tsx
// and the "christmas-lights" block in globals.css after the holidays.
const COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f472b6'];
const BULBS = 24;

export default function ChristmasLights() {
    return (
        <div aria-hidden="true" className="christmas-lights">
            {Array.from({ length: BULBS }, (_, i) => (
                <span
                    key={i}
                    className="christmas-bulb"
                    style={{
                        color: COLORS[i % COLORS.length],
                        animationDelay: `${(i % 5) * 0.3}s`,
                    }}
                />
            ))}
        </div>
    );
}
