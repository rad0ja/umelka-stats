'use client';
import { useEffect, useMemo, useState } from 'react';
import LiveMatchSetup from './LiveMatchSetup';
import LiveGoalTracker from './LiveGoalTracker';
import LiveMatchSummary from './LiveMatchSummary';
import { countsForTeams, parseBoardDraft } from '@/app/utils/boardDraft';

export default function LiveMatchFlow({ players }: any) {
    const [phase, setPhase] = useState<'setup' | 'tracking' | 'summary'>('setup');
    const [teams, setTeams] = useState<any>(null);
    const [goals, setGoals] = useState<any>(null);
    const [assists, setAssists] = useState<any>(null);
    // URL query, read once on mount: a board draft link (/add-match?a=…&b=…) pre-fills the whole flow
    const [search, setSearch] = useState<string | null>(null);

    useEffect(() => { setSearch(window.location.search); }, []);

    const draft = useMemo(
        () => (search && players.length > 0 ? parseBoardDraft(search, players) : null),
        [search, players],
    );

    const startNewMatch = () => {
        // Drop the draft so "Start new match" opens an empty setup
        window.history.replaceState(null, '', window.location.pathname);
        setSearch('');
        setPhase('setup');
    };

    if (search === null) return null;

    return (
        <div className="max-w-lg mx-auto">
            {phase === 'setup' && (
                <LiveMatchSetup players={players} draft={draft} onStart={(t) => { setTeams(t); setPhase('tracking'); }} />
            )}
            {phase === 'tracking' && (
                <LiveGoalTracker
                    {...teams}
                    initialGoals={draft ? countsForTeams(draft.goals, [teams.teamA, teams.teamB]) : undefined}
                    initialAssists={draft ? countsForTeams(draft.assists, [teams.teamA, teams.teamB]) : undefined}
                    onFinish={(g: any, a: any) => { setGoals(g); setAssists(a); setPhase('summary'); }}
                />
            )}
            {phase === 'summary' && (
                <LiveMatchSummary
                    {...teams}
                    goals={goals}
                    assists={assists}
                    date={draft?.date}
                    initialComments={draft?.comments}
                    onDone={startNewMatch}
                />
            )}
        </div>
    );
}
