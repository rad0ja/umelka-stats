'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAllMVPs } from '@/app/utils/getAllMVPs';
import { supabase } from '@/lib/supabase';
import MVPDialog from "@/app/components/MVPDialog";
import {useSeason} from "@/app/context/SeasonContext";
import LeagueTable from "@/app/components/LeagueTable";
import { getMatchesBeforeLastMatchDay } from "@/app/utils/playerHelpers";
import { maskName, maskScore } from "@/app/utils/statsMask";
import { useStatsHidden } from "@/app/hooks/useFeatureFlags";

type MVPPlayer = {
    id: string;
    name: string;
    mvpScore: number;
};

export default function MVPScore() {
    const [rawMvps, setRawMvps] = useState<MVPPlayer[]>([]);
    const [previousScores, setPreviousScores] = useState<Record<string, number>>({});
    const statsHidden = useStatsHidden();
    const { seasonId } = useSeason();

    useEffect(() => {
        const fetchAndCompute = async () => {
            const { data: playersData, error: playerErr } = await supabase.from('players').select('*');
            const { data: matchesData, error: matchErr } = await supabase.from('matches').select('*').eq("season_id", seasonId);

            if (playerErr || matchErr || !playersData || !matchesData) {
                console.error('Error loading data', { playerErr, matchErr });
                return;
            }

            setRawMvps(getAllMVPs(playersData, matchesData));
            setPreviousScores(Object.fromEntries(
                getAllMVPs(playersData, getMatchesBeforeLastMatchDay(matchesData))
                    .filter((p) => p.mvpScore > 0)
                    .map((p) => [p.id, p.mvpScore])
            ));
        };

        fetchAndCompute();
    }, [seasonId]);

    // Masked at render time so toggling the flag re-scrambles without refetching
    const mvps = useMemo(() => rawMvps
        .map((p) => ({ ...p, name: maskName(p.name), mvpScore: maskScore(p.mvpScore, `mvp:${p.id}`) }))
        .sort((a, b) => b.mvpScore - a.mvpScore)
        .filter((p) => p.mvpScore > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rawMvps, statsHidden]);

    return (
        <LeagueTable
            title="🐐 MVP (aka THE GOAT)"
            unit="Points"
            action={<MVPDialog />}
            scores={Object.fromEntries(mvps.map((p) => [p.id, p.mvpScore]))}
            previousScores={previousScores}
            rows={mvps.map((p) => ({ id: p.id, name: p.name, value: p.mvpScore.toFixed(1) }))}
        />
    );
}
