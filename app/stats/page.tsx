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
import { useFeatureFlags } from "@/app/hooks/useFeatureFlags";
import SeasonPicker from "@/app/components/SeasonPicker";
import NoAssistsNote from "@/app/components/NoAssistsNote";
import { assistsNotRecorded } from "@/app/utils/playerHelpers";

export default function StatsFull() {
    const flags = useFeatureFlags();
    const { players, matches, loading } = usePlayerMatchData();
    const { goals, wins, losses, appearances, assists} = usePlayerStats(matches);
    // Older seasons have no assists at all: their assist tables would only rank zeros
    const showAssistTables = !assistsNotRecorded(matches);

    if (loading) return <div className="p-10 text-center text-muted">Loading the tables…</div>

    return (
        <div className="max-w-4xl mx-auto px-4 py-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h1 className="font-display text-4xl font-extrabold italic">League tables</h1>
                <SeasonPicker />
            </div>
            {flags.loaded && flags.hiddenStats && (
                <p className="text-sm text-muted mb-4">🤫 Stats are scrambled until the last match of the season</p>
            )}
            <NoAssistsNote matches={matches} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <MVPScore />

                <TopScorers
                    goals={goals}
                    players={players}
                    showAll={true}
                />

                {showAssistTables && (
                    <TopAssist
                        assists={assists}
                        players={players}
                        showAll={true}
                    />
                )}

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

                {showAssistTables && (
                    <AssistsPerGame
                        appearances={appearances}
                        players={players}
                        assists={assists}
                    />
                )}
            </div>
        </div>
    );
}