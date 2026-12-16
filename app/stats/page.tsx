'use client';

import { usePlayerMatchData } from "@/app/hooks/usePlayerMatchData";
import { usePlayerStats } from "@/app/hooks/usePlayerStats";
import TopScorers from "@/app/components/TopScorers";
import MostWins from "@/app/components/MostWins";
import MostLosses from "@/app/components/MostLosses";
import MatchesPlayed from "@/app/components/MatchesPlayed";
import WinRatios from "@/app/components/WinRatios";
import GoalsPerGame from "@/app/components/GoalsPerGame";
import CanadianPoints from "@/app/components/CanadianPoints";

import MVPScore from "@/app/components/MVPScore";
import TopAssist from "@/app/components/TopAssist";
import CanadianPointsPerGame from "../components/CanadianPointsPerGame";
import AssistsPerGame from "../components/AssistsPerGame";
import { STATS_HIDDEN } from "@/app/utils/statsMask";

import Link from "next/link";

export default function StatsFull() {
    const { players, matches, loading } = usePlayerMatchData();
    const { goals, wins, losses, appearances, assists} = usePlayerStats(matches);

    if (loading) return <div className="text-center">Loading...</div>

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h1 className="text-2xl font-bold mb-6 text-center">🏟️ Player Stats Dashboard - Umelka 2025</h1>
            <div className="text-center mt-10 mb-6">
                <Link href={"/"}
                      className="inline-block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 transition">
                    ⬅️ Back to Dashboard
                </Link>
            </div>
            {STATS_HIDDEN && (
                <p className="text-center text-sm text-gray-500 mb-6">🤫 Stats are scrambled until the last match of the season</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <MVPScore />

                <TopScorers
                    goals={goals}
                    players={players}
                    showAll={true}
                />

                <TopAssist
                    assists={assists}
                    players={players}
                    showAll={true}
                />

                <CanadianPoints
                    players={players}
                    goals={goals}
                    assists={assists}
                    showAll={true}
                />

                  <CanadianPointsPerGame
                    players={players}
                    appearances={appearances}
                    goals={goals}
                    assists={assists}
                    showAll={true}
                />

                <MostWins
                    wins={wins}
                    players={players}
                    showAll={true}
                />

                <MostLosses
                    losses={losses}
                    players={players}
                    showAll={true}
                />

                <MatchesPlayed
                    players={players}
                    appearances={appearances}
                    showAll={true}
                />

                <WinRatios
                    appearances={appearances}
                    players={players}
                    wins={wins}
                />

                <GoalsPerGame
                    appearances={appearances}
                    players={players}
                    goals={goals}
                />

                <AssistsPerGame
                    appearances={appearances}
                    players={players}
                    assists={assists}
                />
            </div>
        </div>
    );
}