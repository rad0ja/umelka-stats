'use client';

import { Match } from "@/app/types";
import { useSeason } from "@/app/context/SeasonContext";
import { getSeasonName } from "@/app/components/SeasonPicker";
import { assistsNotRecorded } from "@/app/utils/playerHelpers";

// Shown on pages with assist-based numbers when the selected season has no assists
// recorded, so nobody compares its Canadian points or MVP scores with newer seasons.
export default function NoAssistsNote({ matches, className = "mb-4" }: {
    matches: Pick<Match, 'assists'>[];
    className?: string;
}) {
    const { seasons, seasonId } = useSeason();
    if (!assistsNotRecorded(matches)) return null;

    const season = getSeasonName(seasons, seasonId) || "this season";
    return (
        <p className={`panel px-4 py-3 text-sm text-muted ${className}`}>
            📝 Assists weren&apos;t recorded in {season}, so Canadian points here count goals only and MVP
            scores are lower than in seasons with assists. Compare them only within this season.
        </p>
    );
}
