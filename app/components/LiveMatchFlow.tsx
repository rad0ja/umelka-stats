'use client';
import { useEffect, useMemo, useState } from 'react';
import LiveMatchSetup from './LiveMatchSetup';
import LiveGoalTracker from './LiveGoalTracker';
import LiveMatchSummary from './LiveMatchSummary';
import BoardReview from './BoardReview';
import { localToday, parseBoardDraft } from '@/app/utils/boardDraft';
import { reviewFromLink, reviewFromRead, type ReviewDraft } from '@/app/utils/boardRead';
import { photoTakenDate, readBoardPhoto } from '@/app/utils/boardReadClient';

type Phase = 'setup' | 'tracking' | 'summary' | 'reading' | 'readFailed' | 'review';

export default function LiveMatchFlow({ players }: any) {
    const [phase, setPhase] = useState<Phase>('setup');
    const [teams, setTeams] = useState<any>(null);
    const [goals, setGoals] = useState<any>(null);
    const [assists, setAssists] = useState<any>(null);
    // URL query, read once on mount: a board draft link (/add-match?a=…&b=…) opens the review screen
    const [search, setSearch] = useState<string | null>(null);
    // A board photo picked here: read by Claude, then attached when the match is saved
    const [photo, setPhoto] = useState<File | null>(null);
    const [review, setReview] = useState<ReviewDraft | null>(null);
    const [readError, setReadError] = useState('');

    useEffect(() => { setSearch(window.location.search); }, []);

    const linkDraft = useMemo(
        () => (search && players.length > 0 ? parseBoardDraft(search, players) : null),
        [search, players],
    );

    useEffect(() => {
        if (linkDraft && phase === 'setup' && !review) {
            setReview(reviewFromLink(linkDraft));
            setPhase('review');
        }
    }, [linkDraft, phase, review]);

    const readPhoto = async (file: File) => {
        setPhoto(file);
        setPhase('reading');
        setReadError('');
        try {
            const [date, read] = await Promise.all([photoTakenDate(file), readBoardPhoto(file)]);
            setReview(reviewFromRead(read, players, date ?? localToday()));
            setPhase('review');
        } catch (e: any) {
            console.error(e);
            setReadError(e.message || 'Reading the board failed.');
            setPhase('readFailed');
        }
    };

    const startNewMatch = () => {
        // Drop the draft and the photo so "Start new match" opens an empty setup
        window.history.replaceState(null, '', window.location.pathname);
        setSearch('');
        setReview(null);
        setPhoto(null);
        setPhase('setup');
    };

    if (search === null) return null;

    return (
        <div className="max-w-lg mx-auto">
            {phase === 'setup' && !linkDraft && (
                <div className="p-4 pb-0">
                    <label className="block w-full text-center bg-pitch text-white font-semibold py-3 rounded cursor-pointer">
                        📸 New match from board photo
                        <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) readPhoto(f); e.target.value = ''; }}
                        />
                    </label>
                    <p className="text-sm text-muted mt-1 text-center">
                        {photo
                            ? '🖼️ The board photo stays attached: pick the teams below and it is saved with the match.'
                            : 'Claude reads the board; you check it and save. Or pick the teams below to track a match live.'}
                    </p>
                </div>
            )}
            {phase === 'setup' && (
                <LiveMatchSetup players={players} onStart={(t) => { setTeams(t); setPhase('tracking'); }} />
            )}
            {phase === 'reading' && (
                <div role="status" className="p-8 text-center">
                    <p className="text-4xl mb-3 animate-pulse">📸</p>
                    <p className="font-semibold">Reading the board…</p>
                    <p className="text-sm text-muted mt-1">Claude counts every tally twice; this takes up to a minute.</p>
                </div>
            )}
            {phase === 'readFailed' && (
                <div className="p-4">
                    <div role="alert" className="mb-4 p-3 rounded border border-red-600 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200">
                        <p className="font-semibold">❌ Couldn&apos;t read the board</p>
                        <p className="text-sm mt-1">{readError}</p>
                    </div>
                    <button onClick={() => photo && readPhoto(photo)} className="w-full bg-pitch text-white font-semibold py-2 rounded">
                        🔁 Try again
                    </button>
                    <button onClick={() => setPhase('setup')} className="w-full mt-2 bg-gray-600 text-white py-2 rounded">
                        ✍️ Enter by hand (the photo stays attached)
                    </button>
                </div>
            )}
            {phase === 'review' && review && (
                <BoardReview players={players} draft={review} photo={photo} onDone={startNewMatch} />
            )}
            {phase === 'tracking' && (
                <LiveGoalTracker
                    {...teams}
                    onFinish={(g: any, a: any) => { setGoals(g); setAssists(a); setPhase('summary'); }}
                />
            )}
            {phase === 'summary' && (
                <LiveMatchSummary
                    {...teams}
                    goals={goals}
                    assists={assists}
                    initialPhoto={photo}
                    onDone={startNewMatch}
                />
            )}
        </div>
    );
}
