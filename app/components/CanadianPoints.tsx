'use client';

import { Player, PlayerTotals } from "@/app/types";
import { getCanadianPoints, getSortedStats } from "@/app/utils/playerHelpers";
import LeagueTable from "@/app/components/LeagueTable";
import { usePlayerStats } from "@/app/hooks/usePlayerStats";
import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";

type Props = {
    players: Player[];
    goals: Record<string, number>;
    assists: Record<string, number>;
    previous?: PlayerTotals; // totals before the last match day
    showAll?: boolean;
}

export default function CanadianPoints({players, goals, assists, previous}: Props) {
    const { matches } = usePlayerMatchData();
    const { canadianPointsTotal } = usePlayerStats(matches);

    const scores = getCanadianPoints({ goals, assists });
    const ids = getSortedStats(scores).map(([id]) => id);

    return (
        <LeagueTable
            title="🧮 Canadian points"
            unit="Goals + assists"
            players={players}
            scores={scores}
            previousScores={previous && getCanadianPoints(previous)}
            rows={ids.map((id) => ({ id, value: canadianPointsTotal(id), detail: `${goals[id] || 0} + ${assists[id] || 0}` }))}
        />
    )
}
