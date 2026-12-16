'use client';

import { Player } from "@/app/types";
import { getSortedStats } from "@/app/utils/playerHelpers";
import CustomBadgeForPlayer from "@/app/components/CustomBadgeForPlayer";

type Props = {
    losses: Record<string, number>;
    players: Player[];
    showAll?: boolean;
}

export default function MostLosses({ losses, players, showAll }: Props) {
    const sortedLosses = getSortedStats(losses);
    const displayedLosses = showAll ? sortedLosses : sortedLosses.slice(0, 5);

    return (
        <div>
            <h2 className="text-xl font-semibold mb-2">💀 Most Losses</h2>
            <ul className="space-y-1">
                {displayedLosses.map(([id, count], index) => (
                    <li key={id} className="flex justify-between border-b py-1">
                        <CustomBadgeForPlayer id={id} players={players} index={index} />
                        <span className="text-sm text-gray-600 dark:text-white">{count} losses</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
