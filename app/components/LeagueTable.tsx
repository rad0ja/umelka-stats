'use client';

import Link from "next/link";
import { Player } from "@/app/types";
import { getPlayerName, getPositions } from "@/app/utils/playerHelpers";
import { useStatsHidden } from "@/app/hooks/useFeatureFlags";

export type LeagueRow = {
    id: string;
    value: string | number;
    detail?: string;
    name?: string;
};

type Props = {
    title: string;
    note?: string;
    unit?: string;
    rows: LeagueRow[];
    // What the table is ranked by, for every ranked player (also those not in `rows`)
    scores: Record<string, number>;
    // The same scores before the last match day, for the movement arrows
    previousScores?: Record<string, number>;
    players?: Player[];
    action?: React.ReactNode;
};

function Movement({ change }: { change: number }) {
    if (!change) return null;
    const up = change > 0;
    const places = Math.abs(change);
    const label = `${up ? "Up" : "Down"} ${places} ${places === 1 ? "position" : "positions"} since the previous match day`;
    return (
        <span
            role="img"
            aria-label={label}
            title={label}
            className={`num shrink-0 text-sm ${up ? "text-green-700 dark:text-green-400" : "text-red-card dark:text-red-400"}`}
        >
            {up ? "▲" : "▼"}{places}
        </span>
    );
}

export default function LeagueTable({ title, note, unit, rows, scores, previousScores, players, action }: Props) {
    const statsHidden = useStatsHidden();
    const positions = getPositions(scores);
    // No arrows during hidden stats: the numbers are scrambled, so any movement would be made up
    const previousPositions = getPositions(statsHidden ? {} : previousScores ?? {});
    const movementOf = (id: string) => previousPositions[id] ? previousPositions[id] - positions[id] : 0;
    // The arrows get their own fixed-width column so they line up; it's left out when nobody moved
    const hasMovement = rows.some((row) => movementOf(row.id) !== 0);
    return (
        <section className="panel overflow-hidden">
            <header className="flex items-center justify-between gap-2 bg-pitch text-white px-4 py-2.5">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">{title}{action}</h2>
                {unit && <span className="text-xs text-white/70">{unit}</span>}
            </header>
            {note && <p className="text-xs text-muted px-4 pt-2">{note}</p>}
            <ol>
                {rows.map((row) => {
                    const position = positions[row.id];
                    return (
                    <li
                        key={row.id}
                        className={`flex items-center gap-3 px-4 py-2 border-b border-line last:border-b-0 ${
                            position === 1 ? "bg-bib/20" : ""
                        }`}
                    >
                        <span
                            className={`num w-7 h-7 shrink-0 grid place-items-center rounded-full text-sm ${
                                position === 1
                                    ? "bg-bib text-ink"
                                    : position <= 3
                                        ? "bg-pitch text-white"
                                        : "text-muted"
                            }`}
                        >
                            {position}
                        </span>
                        {hasMovement && (
                            <span className="w-7 shrink-0 -mx-1 flex">
                                <Movement change={movementOf(row.id)} />
                            </span>
                        )}
                        <Link href={`/players/${row.id}`} className="flex-1 min-w-0 truncate font-medium hover:underline">
                            {row.name ?? getPlayerName(players ?? [], row.id)}
                        </Link>
                        {row.detail && <span className="text-xs text-muted">{row.detail}</span>}
                        <span className="num text-xl min-w-8 text-right">{row.value}</span>
                    </li>
                    );
                })}
            </ol>
        </section>
    );
}
