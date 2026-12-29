'use client';

import { Player } from "@/app/types";
import { getSortedStats } from "@/app/utils/playerHelpers";
import LeagueTable from "@/app/components/LeagueTable";

type Props = {
    losses: Record<string, number>;
    players: Player[];
    previous?: Record<string, number>; // losses before the last match day
    showAll?: boolean;
}

export default function MostLosses({ losses, players, showAll, previous }: Props) {
    const sortedLosses = getSortedStats(losses);
    const displayedLosses = showAll ? sortedLosses : sortedLosses.slice(0, 5);

    return (
       <LeagueTable
           title="💩 Most Loses"
           unit="Loses"
           players={players}
           scores={losses}
           previousScores={previous}
           rows={displayedLosses.map(([id, value]) => ({ id, value }))}
        />   
    );
}
