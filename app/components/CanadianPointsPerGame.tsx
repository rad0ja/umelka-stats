'use client';

import { Player, PlayerTotals } from "@/app/types";
import LeagueTable from "@/app/components/LeagueTable";
import { usePlayerStats } from "@/app/hooks/usePlayerStats";
import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";
import { getCanadianPoints, getPerMatchScores, getSortedStats, MIN_MATCHES_FOR_RATIOS } from "@/app/utils/playerHelpers";

type Props = {
    players: Player[];
    goals: Record<string, number>;
    assists: Record<string, number>;
    appearances: Record<string, number>;
    previous?: PlayerTotals; // totals before the last match day
    showAll?: boolean;
}

export default function CanadianPointsPerGame({players, goals, assists, appearances, previous}: Props) {
    const { matches } = usePlayerMatchData();
    const { getCanadianPointsPerGame, getGoalsPerGame, getAssistsPerGame } = usePlayerStats(matches);

    const scores = getPerMatchScores(getCanadianPoints({ goals, assists }), appearances);
    const ids = getSortedStats(scores).map(([id]) => id);

    return (
        <LeagueTable
            title="🧮 Canadian points per game"
            note={`More than ${MIN_MATCHES_FOR_RATIOS} matches played`}
            unit="Per game"
            players={players}
            scores={scores}
            previousScores={previous && getPerMatchScores(getCanadianPoints(previous), previous.appearances)}
            rows={ids.map((id) => ({ id, value: getCanadianPointsPerGame(id), detail: `${getGoalsPerGame(id)}G + ${getAssistsPerGame(id)}A` }))}
        />
    )
}
