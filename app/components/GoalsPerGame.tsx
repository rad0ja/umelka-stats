'use client';

import { Player, PlayerTotals } from "@/app/types";
import { usePlayerStats } from "@/app/hooks/usePlayerStats";
import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";
import LeagueTable from "@/app/components/LeagueTable";
import { getPerMatchScores, getSortedStats, MIN_MATCHES_FOR_RATIOS } from "@/app/utils/playerHelpers";

type Props = {
    appearances: Record<string, number>;
    players: Player[];
    goals: Record<string, number>;
    previous?: PlayerTotals; // totals before the last match day
}

export default function GoalsPerGame({appearances, players, goals, previous}: Props) {
    const { matches} = usePlayerMatchData();
    const { getGoalsPerGame } = usePlayerStats(matches);

    const scores = getPerMatchScores(goals, appearances);
    const ids = getSortedStats(scores).map(([id]) => id);

    return (
        <LeagueTable
            title="⚽ Goals per game"
            note={`More than ${MIN_MATCHES_FOR_RATIOS} matches played`}
            unit="Per game"
            players={players}
            scores={scores}
            previousScores={previous && getPerMatchScores(previous.goals, previous.appearances)}
            rows={ids.map((id) => ({ id, value: getGoalsPerGame(id) }))}
        />
    )
}
