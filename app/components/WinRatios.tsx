'use client';

import { Player, PlayerTotals } from "@/app/types";
import { usePlayerStats } from "@/app/hooks/usePlayerStats";
import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";
import LeagueTable from "@/app/components/LeagueTable";
import { getPerMatchScores, getSortedStats, MIN_MATCHES_FOR_RATIOS } from "@/app/utils/playerHelpers";

type Props = {
    appearances: Record<string, number>;
    players: Player[];
    wins: Record<string, number>;
    previous?: PlayerTotals; // totals before the last match day
}

export default function WinRatios({appearances, players, wins, previous}: Props)  {
    const { matches } = usePlayerMatchData();
    const { getWinRatio } = usePlayerStats(matches);

    const scores = getPerMatchScores(wins, appearances);
    const ids = getSortedStats(scores).map(([id]) => id);

    return (
        <LeagueTable
            title="📈 Win ratios"
            note={`More than ${MIN_MATCHES_FOR_RATIOS} matches played`}
            unit="Win rate"
            players={players}
            scores={scores}
            previousScores={previous && getPerMatchScores(previous.wins, previous.appearances)}
            rows={ids.map((id) => ({ id, value: getWinRatio(id) }))}
        />
    )
}
