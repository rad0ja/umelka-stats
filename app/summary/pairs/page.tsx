'use client';

import { useMemo } from "react";
import Link from "next/link";
import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";
import SeasonSummaryShell from "@/app/components/SeasonSummaryShell";
import { getPlayerName, MIN_MATCHES_FOR_RATIOS } from "@/app/utils/playerHelpers";
import { computeSeasonSummary } from "@/app/utils/seasonSummary";

function PairsTable() {
    const { players, matches, loading } = usePlayerMatchData();
    const summary = useMemo(() => computeSeasonSummary(matches, players), [matches, players]);

    if (loading) return <div className="text-center">Loading...</div>

    const { playerIds, together } = summary.pairTable;
    if (playerIds.length < 2) {
        return (
            <p className="text-center text-gray-500 mt-6">
                The table needs at least two players with {MIN_MATCHES_FOR_RATIOS + 1}+ matches in this season.
            </p>
        );
    }

    const regulars = playerIds
        .map((id) => ({ id, name: getPlayerName(players, id) }))
        .sort((a, b) => a.name.localeCompare(b.name));
    const max = Math.max(...Object.values(together), 1);

    return (
        <>
            <p className="text-center text-sm text-gray-500 mb-6">
                Matches in the same team, players with {MIN_MATCHES_FOR_RATIOS + 1}+ matches.
                Column numbers match the rows.
            </p>
            <div className="overflow-x-auto">
                <table className="mx-auto text-sm border-collapse">
                    <thead>
                        <tr>
                            <th className="sticky left-0 bg-background" />
                            {regulars.map((player, i) => (
                                <th key={player.id} scope="col" title={player.name} className="w-9 p-1 border border-line">
                                    {i + 1}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {regulars.map((row, i) => (
                            <tr key={row.id}>
                                <th scope="row" className="sticky left-0 bg-background text-left font-medium whitespace-nowrap py-1 pr-3 border-b border-line">
                                    {i + 1}.{" "}
                                    <Link href={`/players/${row.id}`} className="hover:underline text-blue-800 dark:text-blue-400">
                                        {row.name}
                                    </Link>
                                </th>
                                {regulars.map((column) => {
                                    if (column.id === row.id) {
                                        return <td key={column.id} className="border border-line bg-surface-2" />;
                                    }
                                    const count = together[[row.id, column.id].sort().join("|")];
                                    return (
                                        <td key={column.id} title={`${row.name} & ${column.name}`}
                                            className="text-center tabular-nums p-1 border border-line"
                                            style={{ backgroundColor: `rgb(34 197 94 / ${(count / max) * 0.55})` }}>
                                            {count}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}

export default function PairsPage() {
    return (
        <SeasonSummaryShell title="👯 Pairs" backHref="/summary" backLabel="⬅️ Back to Season Summary">
            <PairsTable />
        </SeasonSummaryShell>
    );
}
