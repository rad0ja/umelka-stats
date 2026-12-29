'use client';

import { Player } from "@/app/types";
import { getSortedStats } from "@/app/utils/playerHelpers";
import LeagueTable from "@/app/components/LeagueTable";

type Props = {
    goals: Record<string, number>;
    players: Player[];
    previous?: Record<string, number>; // goals before the last match day
    showAll?: boolean;
}

export default function TopScorers({ goals, players, showAll, previous }: Props) {
    const sortedGoals = getSortedStats(goals)
    const displayedGoals = showAll ? sortedGoals : sortedGoals.slice(0, 5);

    return (
        <LeagueTable
            title="🥅 Top scorers"
            unit="Goals"
            players={players}
            scores={goals}
            previousScores={previous}
            rows={displayedGoals.map(([id, value]) => ({ id, value }))}
        />
    );
}
