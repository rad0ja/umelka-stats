'use client';

import Link from "next/link";
import { useSeason } from "@/app/context/SeasonContext";
import SeasonPicker, { getSeasonName } from "@/app/components/SeasonPicker";
import { useStatsHidden } from "@/app/hooks/useFeatureFlags";

type Props = {
    title: string;
    backHref: string;
    backLabel: string;
    children: React.ReactNode;
};

// Frame of the season summary pages: asks for a season and keeps the content locked while stats are hidden
export default function SeasonSummaryShell({ title, backHref, backLabel, children }: Props) {
    const statsHidden = useStatsHidden();
    const { seasonId, seasons } = useSeason();

    if (!seasonId) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-6">
                <div className="text-center text-lg font-medium">
                    👉 Please select a season to continue
                </div>
                <SeasonPicker />
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h1 className="text-2xl font-bold mb-2 text-center">{title} - {getSeasonName(seasons, seasonId)}</h1>
            {statsHidden ? (
                <p className="text-center text-gray-500 mt-6">🤫 Season summary unlocks after the last match of the season</p>
            ) : (
                children
            )}
            <div className="text-center mt-10">
                <Link href={backHref}
                      className="inline-block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 transition">
                    {backLabel}
                </Link>
            </div>
        </div>
    );
}
