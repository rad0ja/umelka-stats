// Board read: a Board photo read by Claude inside the app (POST /api/board-read), and the review draft
// built from it or from a board draft link. Claude only reads text and counts off the board; matching a
// board name to a player happens here, in code, by nickname (see docs/adr/0001-read-the-board-in-the-app.md).
// Pure functions only, shared by the API route and the review screen.

import { BoardDraft } from "@/app/utils/boardDraft";

export const MAX_COUNT = 50;

/** One player row on the board, as Claude read it. */
export type BoardReadRow = {
    boardName: string;
    // The known nickname Claude reads this name as, or null when it matches none
    nickname: string | null;
    goals: number;
    assists: number;
    // Why this row is uncertain (smudged tally, unclear name …), or null
    doubt: string | null;
};

export type BoardRead = {
    isBoard: boolean;
    teamA: BoardReadRow[]; // Barevní
    teamB: BoardReadRow[]; // Zelení
    // The team score tally at the top of the board, when it can be read
    tallyA: number | null;
    tallyB: number | null;
    notes: string[];
};

export type BoardReadErrorCode = 'unauthorized' | 'bad_request' | 'not_configured' | 'not_a_board' | 'upstream';
export type BoardReadResponse = { read: BoardRead } | { error: BoardReadErrorCode; message: string };

/** Same rule as the database's normalize_nickname(): trimmed, lower case, accents removed. */
export function normalizeNickname(value: string): string {
    return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** "PEPA" → "Pepa"; names already in mixed case are kept as written. */
export function nicknameFromBoard(boardName: string): string {
    const name = boardName.trim().replace(/\s+/g, ' ');
    if (name !== name.toUpperCase()) return name;
    return name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}

export type RosterPlayer = { id: string; name: string; nicknames?: string[] | null };

export type ReviewRow = {
    key: string;
    team: 'A' | 'B';
    // As written on the board; null for rows from a board draft link
    boardName: string | null;
    playerId: string | null;
    // The row didn't match a nickname: the board name becomes the picked player's nickname on Save
    learnNickname: boolean;
    goals: number;
    assists: number;
    doubt: string | null;
};

export type ReviewDraft = {
    source: 'photo' | 'link';
    date: string;
    rows: ReviewRow[];
    comments: string;
    // Things to tell the person reviewing (link problems, Claude's notes)
    notes: string[];
    tally: { a: number; b: number } | null;
};

const clampCount = (n: unknown) =>
    typeof n === 'number' && Number.isInteger(n) ? Math.min(MAX_COUNT, Math.max(0, n)) : 0;

/** Find the player whose nicknames include this name, ignoring case and accents. */
export function playerByNickname(players: RosterPlayer[], name: string | null): RosterPlayer | null {
    if (!name) return null;
    const key = normalizeNickname(name);
    if (!key) return null;
    return players.find((p) => (p.nicknames ?? []).some((n) => normalizeNickname(n) === key)) ?? null;
}

export function teamSum(rows: ReviewRow[], team: 'A' | 'B', field: 'goals' | 'assists'): number {
    return rows.filter((r) => r.team === team).reduce((sum, r) => sum + r[field], 0);
}

export function reviewFromRead(read: BoardRead, players: RosterPlayer[], date: string): ReviewDraft {
    const used = new Set<string>();
    const toRows = (rows: BoardReadRow[], team: 'A' | 'B') =>
        rows.map((row, i): ReviewRow => {
            // Claude's pick first, then the board text itself; a player already used stays unmatched
            const candidate = playerByNickname(players, row.nickname) ?? playerByNickname(players, row.boardName);
            const player = candidate && !used.has(candidate.id) ? candidate : null;
            if (player) used.add(player.id);
            return {
                key: `${team}${i}`,
                team,
                boardName: row.boardName,
                playerId: player?.id ?? null,
                learnNickname: !player,
                goals: clampCount(row.goals),
                assists: clampCount(row.assists),
                doubt: candidate && !player
                    ? [row.doubt, `reads as ${candidate.name}, who is already on another row`].filter(Boolean).join('; ')
                    : row.doubt,
            };
        });
    const rows = [...toRows(read.teamA, 'A'), ...toRows(read.teamB, 'B')];
    const tally = read.tallyA !== null && read.tallyB !== null ? { a: read.tallyA, b: read.tallyB } : null;
    const disagrees = tally && (tally.a !== teamSum(rows, 'A', 'goals') || tally.b !== teamSum(rows, 'B', 'goals'));
    return {
        source: 'photo',
        date,
        rows,
        comments: disagrees ? `Board tally: ${tally.a}:${tally.b}` : '',
        notes: read.notes,
        tally,
    };
}

export function reviewFromLink(draft: BoardDraft): ReviewDraft {
    const toRows = (team: 'A' | 'B') =>
        (team === 'A' ? draft.teamA : draft.teamB).map((p, i): ReviewRow => ({
            key: `${team}${i}`,
            team,
            boardName: null,
            playerId: p.id,
            learnNickname: false,
            goals: draft.goals[p.id] ?? 0,
            assists: draft.assists[p.id] ?? 0,
            doubt: null,
        }));
    const tallyMatch = draft.comments.match(/Board tally:?\s*(\d+)\s*:\s*(\d+)/i);
    return {
        source: 'link',
        date: draft.date,
        rows: [...toRows('A'), ...toRows('B')],
        comments: draft.comments,
        notes: draft.problems,
        tally: tallyMatch ? { a: Number(tallyMatch[1]), b: Number(tallyMatch[2]) } : null,
    };
}

/** Everything that blocks Save, as messages for the person reviewing. */
export function reviewProblems(rows: ReviewRow[], players: RosterPlayer[]): string[] {
    const problems: string[] = [];
    const unmatched = rows.filter((r) => !r.playerId);
    if (unmatched.length > 0) {
        problems.push(`Pick a player for ${unmatched.map((r) => r.boardName ?? '?').join(', ')}.`);
    }
    const seen = new Map<string, number>();
    for (const r of rows) if (r.playerId) seen.set(r.playerId, (seen.get(r.playerId) ?? 0) + 1);
    for (const [id, count] of seen) {
        if (count > 1) problems.push(`${players.find((p) => p.id === id)?.name ?? 'A player'} is on ${count} rows.`);
    }
    if (!rows.some((r) => r.team === 'A') || !rows.some((r) => r.team === 'B')) {
        problems.push('Each team needs at least one player.');
    }
    return problems;
}

/** Validate and tidy Claude's JSON so the rest of the app can trust its shape. */
export function sanitizeBoardRead(raw: any, knownNicknames: string[]): BoardRead {
    const known = new Map(knownNicknames.map((n) => [normalizeNickname(n), n]));
    const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const rows = (list: unknown): BoardReadRow[] =>
        (Array.isArray(list) ? list : [])
            .map((r: any) => ({
                boardName: text(r?.boardName, 60),
                nickname: typeof r?.nickname === 'string' ? known.get(normalizeNickname(r.nickname)) ?? null : null,
                goals: clampCount(r?.goals),
                assists: clampCount(r?.assists),
                doubt: text(r?.doubt) || null,
            }))
            .filter((r) => r.boardName);
    const tally = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 200 ? v : null);
    return {
        isBoard: raw?.isBoard !== false,
        teamA: rows(raw?.teamA),
        teamB: rows(raw?.teamB),
        tallyA: tally(raw?.tallyA),
        tallyB: tally(raw?.tallyB),
        notes: (Array.isArray(raw?.notes) ? raw.notes : []).map((n: unknown) => text(n, 300)).filter(Boolean),
    };
}
