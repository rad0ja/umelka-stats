'use client'

import {Player} from "@/app/types";
import {getSortedStats} from "@/app/utils/playerHelpers";
import LeagueTable from "@/app/components/LeagueTable";

type Props = {
    assists: Record<string, number>;
    players: Player[];
    previous?: Record<string, number>; // assists before the last match day
    showAll?: boolean;
}

export default function TopAssist({assists, players, showAll, previous }: Props) {
    const sortedAssists = getSortedStats(assists);
    const displayedAssists = showAll ? sortedAssists : sortedAssists.slice(0, 5);

    return (
        <LeagueTable
            title="🤝 Top assists"
            unit="Assists"
            players={players}
            scores={assists}
            previousScores={previous}
            rows={displayedAssists.map(([id, value]) => ({ id, value }))}
        />
    )
}
