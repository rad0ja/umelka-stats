'use client';
// Review screen for a Board draft (from a board photo read in the app, or from a board draft link):
// check what was read against the photo, fix it in place and save with one tap.
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { uploadBoardPhoto } from '@/app/utils/boardPhoto';
import { formatMatchDate } from '@/app/utils/boardDraft';
import {
    MAX_COUNT,
    nicknameFromBoard,
    normalizeNickname,
    reviewProblems,
    teamSum,
    type ReviewDraft,
    type ReviewRow,
    type RosterPlayer,
} from '@/app/utils/boardRead';
import { TEAM_EMOJI, TEAM_NAMES } from '@/app/utils/teamNames';
import { seasonForDate, useSeason } from '@/app/context/SeasonContext';

type Props = {
    players: RosterPlayer[];
    draft: ReviewDraft;
    photo: File | null;
    onDone: () => void;
};

const TEAMS = ['A', 'B'] as const;

export default function BoardReview({ players: initialPlayers, draft, photo: initialPhoto, onDone }: Props) {
    const [roster, setRoster] = useState<RosterPlayer[]>(initialPlayers);
    const [regulars, setRegulars] = useState<string[]>([]); // player ids, most frequent in the last 10 matches first
    const [rows, setRows] = useState<ReviewRow[]>(draft.rows);
    const [date, setDate] = useState(draft.date);
    const [comments, setComments] = useState(draft.comments);
    const [jerseyPlayerId, setJerseyPlayerId] = useState('');
    const [photo, setPhoto] = useState<File | null>(initialPhoto);
    const [photoUrl, setPhotoUrl] = useState('');
    const [zoomed, setZoomed] = useState(false);
    const [sameDay, setSameDay] = useState<{ score_a: number; score_b: number }[]>([]);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
    const [saveError, setSaveError] = useState('');
    const [savedMatchId, setSavedMatchId] = useState('');
    const [nicknameWarnings, setNicknameWarnings] = useState<string[]>([]);
    const [photoStatus, setPhotoStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
    const [photoError, setPhotoError] = useState('');
    const { seasons, loaded: seasonsLoaded } = useSeason();
    const season = seasonForDate(seasons, date);

    useEffect(() => setRoster(initialPlayers), [initialPlayers]);

    // A player added in /players-manager (opened in another tab) shows up when you come back here
    const reloadRoster = useCallback(async () => {
        const { data } = await supabase.from('players').select('id, name, nicknames').order('name');
        if (data) setRoster(data);
    }, []);
    useEffect(() => {
        const onVisible = () => { if (document.visibilityState === 'visible') reloadRoster(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [reloadRoster]);

    useEffect(() => {
        (async () => {
            const { data } = await supabase.from('matches').select('team_a, team_b').order('date', { ascending: false }).limit(10);
            const counts = new Map<string, number>();
            for (const m of data ?? []) for (const id of [...m.team_a, ...m.team_b]) counts.set(id, (counts.get(id) ?? 0) + 1);
            setRegulars([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id));
        })();
    }, []);

    useEffect(() => {
        let stale = false;
        (async () => {
            const { data } = await supabase.from('matches').select('score_a, score_b').eq('date', date);
            if (!stale) setSameDay(data ?? []);
        })();
        return () => { stale = true; };
    }, [date]);

    useEffect(() => {
        if (!photo) { setPhotoUrl(''); return; }
        const url = URL.createObjectURL(photo);
        setPhotoUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [photo]);

    const nameOf = (id: string | null) => roster.find((p) => p.id === id)?.name ?? '?';
    const scoreA = teamSum(rows, 'A', 'goals');
    const scoreB = teamSum(rows, 'B', 'goals');
    const problems = useMemo(() => reviewProblems(rows, roster), [rows, roster]);
    const tallyDiffers = draft.tally && (draft.tally.a !== scoreA || draft.tally.b !== scoreB);
    const usedIds = new Set(rows.map((r) => r.playerId).filter(Boolean));

    // Dropdown order: regulars from the last 10 matches, then everyone else alphabetically
    const pickOrder = useMemo(() => {
        const byName = [...roster].sort((a, b) => a.name.localeCompare(b.name));
        const regularSet = new Set(regulars);
        return {
            regulars: regulars.map((id) => roster.find((p) => p.id === id)).filter((p): p is RosterPlayer => !!p),
            others: byName.filter((p) => !regularSet.has(p.id)),
        };
    }, [roster, regulars]);

    const update = (key: string, patch: Partial<ReviewRow>) =>
        setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    const remove = (key: string) => setRows((prev) => prev.filter((r) => r.key !== key));
    const addRow = (team: 'A' | 'B', playerId: string) =>
        setRows((prev) => [...prev, {
            key: `${team}+${Date.now()}`, team, boardName: null, playerId, learnNickname: false, goals: 0, assists: 0, doubt: null,
        }]);
    const setCount = (key: string, field: 'goals' | 'assists', value: string) => {
        const n = Number(value);
        update(key, { [field]: Number.isInteger(n) ? Math.min(MAX_COUNT, Math.max(0, n)) : 0 });
    };

    const uploadPhoto = async (matchId: string) => {
        if (!photo) return;
        setPhotoStatus('uploading');
        setPhotoError('');
        try {
            await uploadBoardPhoto(matchId, photo);
            setPhotoStatus('done');
        } catch (e: any) {
            console.error(e);
            setPhotoError(e.message || 'Unknown error');
            setPhotoStatus('error');
        }
    };

    // The board name becomes a nickname of the player picked for an unmatched row (unless they have it already)
    const learnNicknames = async (): Promise<string[]> => {
        const warnings: string[] = [];
        for (const r of rows) {
            if (!r.learnNickname || !r.boardName || !r.playerId) continue;
            const nickname = nicknameFromBoard(r.boardName);
            const { data, error } = await supabase.from('players').select('name, nicknames').eq('id', r.playerId).single();
            if (error || !data) { warnings.push(`${r.boardName}: ${error?.message ?? 'player not found'}`); continue; }
            const current: string[] = data.nicknames ?? [];
            if (current.some((n) => normalizeNickname(n) === normalizeNickname(nickname))) continue;
            const { error: updateError } = await supabase.from('players').update({ nicknames: [...current, nickname] }).eq('id', r.playerId);
            if (updateError) warnings.push(`"${nickname}" for ${data.name}: ${updateError.message}`);
        }
        return warnings;
    };

    const save = async () => {
        if (saveStatus === 'saving' || saveStatus === 'success' || problems.length > 0) return;
        if (!season) {
            setSaveError(!seasonsLoaded
                ? 'The season list is still loading. Wait a moment and try again.'
                : `No season covers ${formatMatchDate(date)}. Add or extend a season in the seasons table first.`);
            setSaveStatus('error');
            return;
        }
        setSaveStatus('saving');
        setSaveError('');
        const ids = (team: 'A' | 'B') => rows.filter((r) => r.team === team).map((r) => r.playerId as string);
        const counts = (field: 'goals' | 'assists') =>
            Object.fromEntries(rows.filter((r) => r[field] > 0).map((r) => [r.playerId as string, r[field]]));
        const { data, error } = await supabase.from('matches').insert({
            team_a: ids('A'),
            team_b: ids('B'),
            score_a: scoreA,
            score_b: scoreB,
            goals: counts('goals'),
            assists: counts('assists'),
            comments,
            date,
            season_id: Number(season.id),
            jersey_player_id: jerseyPlayerId || null,
        }).select('id').single();
        if (error) {
            console.error(error);
            setSaveError(error.message || 'Unknown error');
            setSaveStatus('error');
            return;
        }
        // The match is saved either way; nicknames and the photo are best effort with their own messages
        setSaveStatus('success');
        setSavedMatchId(data.id);
        setNicknameWarnings(await learnNicknames());
        await uploadPhoto(data.id);
    };

    if (saveStatus === 'success') {
        return (
            <div className="p-4">
                <div role="status" className="mb-4 p-4 rounded border border-green-600 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200">
                    <p className="font-bold text-lg">✅ Match saved successfully!</p>
                    <p className="text-sm mt-1">Final score: {TEAM_EMOJI.A} {scoreA} : {scoreB} {TEAM_EMOJI.B}</p>
                </div>
                {nicknameWarnings.length > 0 && (
                    <div role="alert" className="mb-4 p-3 rounded border border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-sm">
                        <p className="font-semibold">⚠️ Some nicknames weren&apos;t saved (the match is):</p>
                        <ul className="list-disc pl-5 mt-1">{nicknameWarnings.map((w) => <li key={w}>{w}</li>)}</ul>
                    </div>
                )}
                {photoStatus === 'uploading' && <p role="status" className="mb-4 text-sm">⏳ Uploading board photo...</p>}
                {photoStatus === 'done' && <p role="status" className="mb-4 text-sm">🖼️ Board photo attached.</p>}
                {photoStatus === 'error' && (
                    <div role="alert" className="mb-4 p-3 rounded border border-red-600 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200">
                        <p className="font-semibold">❌ The board photo didn&apos;t upload (the match itself is saved).</p>
                        {photoError && <p className="text-sm mt-1">{photoError}</p>}
                        <button onClick={() => uploadPhoto(savedMatchId)} className="w-full mt-2 bg-red-600 text-white py-2 rounded">
                            🔁 Retry photo upload
                        </button>
                    </div>
                )}
                <button onClick={onDone} className="w-full bg-pitch text-white font-semibold py-2 rounded">➕ Start new match</button>
                <Link href="/" className="block w-full mt-2 text-center bg-gray-600 text-white py-2 rounded">🏠 Back to dashboard</Link>
            </div>
        );
    }

    const playerSelect = (r: ReviewRow) => (
        <select
            value={r.playerId ?? ''}
            onChange={(e) => update(r.key, { playerId: e.target.value || null })}
            aria-label={`Player for ${r.boardName ?? 'row'}`}
            className={`w-full min-w-0 p-1 border rounded bg-surface text-foreground ${r.playerId ? 'border-line' : 'border-red-600'}`}
        >
            <option value="">— pick a player —</option>
            {[['Regulars', pickOrder.regulars], ['Everyone else', pickOrder.others]].map(([label, list]) => (
                <optgroup key={label as string} label={label as string}>
                    {(list as RosterPlayer[]).map((p) => (
                        <option key={p.id} value={p.id} disabled={usedIds.has(p.id) && p.id !== r.playerId}>{p.name}</option>
                    ))}
                </optgroup>
            ))}
        </select>
    );

    return (
        <div className="p-4">
            <h2 className="font-bold text-xl mb-2">📸 Check the board</h2>

            {photoUrl ? (
                <div className={`mb-3 rounded border border-line ${zoomed ? 'overflow-auto max-h-[70vh]' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={photoUrl}
                        alt="Board photo"
                        onClick={() => setZoomed((z) => !z)}
                        className={zoomed ? 'max-w-none w-[200%] cursor-zoom-out' : 'w-full max-h-72 object-contain cursor-zoom-in'}
                    />
                    <p className="text-xs text-muted p-1">Tap the photo to {zoomed ? 'zoom out' : 'zoom in'}.</p>
                </div>
            ) : (
                <div className="mb-3">
                    <label className="block font-semibold mb-1">📷 Attach board photo</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                        className="w-full text-sm file:mr-3 file:px-3 file:py-1 file:rounded file:border file:border-line file:bg-surface-2 file:text-foreground"
                    />
                </div>
            )}

            {draft.notes.length > 0 && (
                <ul className="mb-3 p-3 rounded border border-line bg-surface-2 text-sm list-disc pl-8">
                    {draft.notes.map((n) => <li key={n}>{n}</li>)}
                </ul>
            )}

            <p className="text-2xl font-bold text-center my-3">
                {TEAM_EMOJI.A} {scoreA} : {scoreB} {TEAM_EMOJI.B}
            </p>
            {tallyDiffers && (
                <p role="alert" className="mb-3 p-2 rounded border border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-sm">
                    ⚠️ The board&apos;s team tally says {draft.tally!.a} : {draft.tally!.b}. The score is the sum of the player rows; recount if you can.
                </p>
            )}

            {TEAMS.map((team) => {
                const teamRows = rows.filter((r) => r.team === team);
                const goals = teamSum(rows, team, 'goals');
                const assists = teamSum(rows, team, 'assists');
                return (
                    <section key={team} className="mb-4">
                        <h3 className="font-semibold mb-1">{TEAM_EMOJI[team]} {TEAM_NAMES[team]}</h3>
                        <div className="grid grid-cols-[1fr_3.5rem_3.5rem_auto] gap-x-2 gap-y-1 items-center text-sm">
                            <span className="text-muted text-xs">Player</span>
                            <span className="text-muted text-xs text-center">G</span>
                            <span className="text-muted text-xs text-center">A</span>
                            <span />
                            {teamRows.map((r) => (
                                <div key={r.key} className={`contents ${r.doubt ? '[&>*]:bg-amber-50 dark:[&>*]:bg-amber-950' : ''}`}>
                                    <div className="min-w-0 py-1">
                                        {r.boardName && (
                                            <span className="block text-xs text-muted truncate">
                                                board: <span className="font-mono">{r.boardName}</span>
                                            </span>
                                        )}
                                        {playerSelect(r)}
                                        {r.doubt && <span className="block text-xs text-amber-800 dark:text-amber-200">⚠️ {r.doubt}</span>}
                                    </div>
                                    <input
                                        type="number" inputMode="numeric" min={0} max={MAX_COUNT} value={r.goals}
                                        onChange={(e) => setCount(r.key, 'goals', e.target.value)}
                                        aria-label={`Goals ${r.boardName ?? nameOf(r.playerId)}`}
                                        className="w-full p-1 border border-line rounded bg-surface text-foreground text-center"
                                    />
                                    <input
                                        type="number" inputMode="numeric" min={0} max={MAX_COUNT} value={r.assists}
                                        onChange={(e) => setCount(r.key, 'assists', e.target.value)}
                                        aria-label={`Assists ${r.boardName ?? nameOf(r.playerId)}`}
                                        className="w-full p-1 border border-line rounded bg-surface text-foreground text-center"
                                    />
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => update(r.key, { team: team === 'A' ? 'B' : 'A' })}
                                            title={`Move to ${TEAM_NAMES[team === 'A' ? 'B' : 'A']}`}
                                            aria-label={`Move ${r.boardName ?? nameOf(r.playerId)} to ${TEAM_NAMES[team === 'A' ? 'B' : 'A']}`}
                                            className="px-2 py-1 rounded border border-line bg-surface-2"
                                        >⇄</button>
                                        <button
                                            onClick={() => remove(r.key)}
                                            title="Remove row"
                                            aria-label={`Remove ${r.boardName ?? nameOf(r.playerId)}`}
                                            className="px-2 py-1 rounded border border-line bg-surface-2"
                                        >✕</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-sm">
                            <select
                                value=""
                                onChange={(e) => e.target.value && addRow(team, e.target.value)}
                                aria-label={`Add a player to ${TEAM_NAMES[team]}`}
                                className="p-1 border border-line rounded bg-surface text-foreground"
                            >
                                <option value="">+ Add a player</option>
                                {[...pickOrder.regulars, ...pickOrder.others].filter((p) => !usedIds.has(p.id)).map((p) => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                            <span className="text-muted">{goals} G · {assists} A</span>
                        </div>
                        {assists > goals && (
                            <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">⚠️ More assists than goals: worth a recount.</p>
                        )}
                    </section>
                );
            })}

            <p className="text-sm mb-4">
                Someone new isn&apos;t in the list?{' '}
                <a href="/players-manager" target="_blank" rel="noopener" className="underline">Add them in the players manager</a>
                {' '}(opens a new tab; this list refreshes when you come back).
            </p>

            <div className="mb-4">
                <label className="block font-semibold mb-1" htmlFor="review-date">📅 Date</label>
                <input
                    id="review-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)}
                    className="p-2 border border-line bg-surface text-foreground rounded"
                />
                <span className="ml-2 text-sm text-muted">{formatMatchDate(date)}{season && <> · 🗓️ {season.name}</>}</span>
                {sameDay.length > 0 && (
                    <p role="alert" className="mt-2 p-2 rounded border border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-sm">
                        ⚠️ Already saved on this date: {sameDay.map((m) => `${TEAM_EMOJI.A} ${m.score_a} : ${m.score_b} ${TEAM_EMOJI.B}`).join(', ')}. Save only if this is a second match.
                    </p>
                )}
            </div>

            <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Add comments about the match..."
                className="w-full p-2 border border-line bg-surface text-foreground placeholder:text-muted rounded mb-4"
            />

            <div className="mb-4">
                <label className="block font-semibold mb-2" htmlFor="review-jersey">👕 Jersey service (takes the jerseys home)</label>
                <select
                    id="review-jersey" value={jerseyPlayerId} onChange={(e) => setJerseyPlayerId(e.target.value)}
                    className="w-full p-2 border border-line bg-surface text-foreground rounded"
                >
                    <option value="">Nobody</option>
                    {rows.filter((r) => r.playerId).map((r) => (
                        <option key={r.key} value={r.playerId!}>{nameOf(r.playerId)}</option>
                    ))}
                </select>
            </div>

            {problems.length > 0 && (
                <ul className="mb-3 text-sm text-red-700 dark:text-red-300 list-disc pl-5">
                    {problems.map((p) => <li key={p}>{p}</li>)}
                </ul>
            )}
            {saveStatus === 'error' && (
                <div role="alert" className="mb-4 p-3 rounded border border-red-600 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200">
                    <p className="font-semibold">❌ Saving the match failed. Please try again.</p>
                    {saveError && <p className="text-sm mt-1">{saveError}</p>}
                </div>
            )}
            <button
                onClick={save}
                disabled={saveStatus === 'saving' || problems.length > 0}
                className="w-full bg-pitch text-white font-semibold py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {saveStatus === 'saving' ? '⏳ Saving...' : saveStatus === 'error' ? '🔁 Retry Save' : '✅ Save match'}
            </button>
        </div>
    );
}
