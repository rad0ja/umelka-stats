// Board draft: a match read off a board photo (by the board-draft Claude skill) and handed over
// as a link that opens /add-match pre-filled. Nothing is saved until someone reviews it in the app.
//
// Link format (kept to characters an LLM can write without encoding tools):
//   /add-match?date=2026-12-01&a=56d7386b:3:5,653c6fe7:4:1&b=f2434abe:6:1&note=Board+tally+15:18
//   a / b  = team_a (Barevni) / team_b (Zeleni), see teamNames.ts, comma-separated `ref:goals:assists`
//   ref    = the first 8+ characters of the player's id (a full uuid works too)
//   date   = YYYY-MM-DD, optional (defaults to today)
//   note   = optional, pre-fills the match comment
// Pure functions only, so it can be tested without React or Supabase.

import { Player } from "@/app/types";
import { TEAM_NAMES } from "@/app/utils/teamNames";

export type BoardDraft = {
    date: string;
    teamA: Player[];
    teamB: Player[];
    goals: Record<string, number>;
    assists: Record<string, number>;
    comments: string;
    // Anything in the link that couldn't be used, shown to the person reviewing the draft
    problems: string[];
};

const MAX_COUNT = 50;

/** Today's date in the browser's time zone, as YYYY-MM-DD (toISOString would give the UTC date). */
export function localToday(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(`${value}T12:00:00`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Returns null when the URL carries no board draft (no `a` and no `b`). */
export function parseBoardDraft(search: string, players: Player[]): BoardDraft | null {
    const params = new URLSearchParams(search);
    const rawA = params.get('a');
    const rawB = params.get('b');
    if (rawA === null && rawB === null) return null;

    const problems: string[] = [];
    const goals: Record<string, number> = {};
    const assists: Record<string, number> = {};
    const seen = new Set<string>();

    const parseCount = (value: string | undefined, what: string, ref: string): number => {
        if (value === undefined || value === '') return 0;
        const n = Number(value);
        if (!Number.isInteger(n) || n < 0 || n > MAX_COUNT) {
            problems.push(`Ignored ${what} "${value}" for ${ref} (must be 0–${MAX_COUNT}).`);
            return 0;
        }
        return n;
    };

    const parseTeam = (raw: string | null, label: string): Player[] => {
        const team: Player[] = [];
        for (const entry of (raw ?? '').split(',').map((e) => e.trim()).filter(Boolean)) {
            const [ref, g, a] = entry.split(':');
            const key = ref.toLowerCase();
            const matches = key.length >= 8 ? players.filter((p) => p.id.toLowerCase().startsWith(key)) : [];
            if (matches.length !== 1) {
                problems.push(matches.length === 0
                    ? `${label}: no player with id ${ref} — add them in setup.`
                    : `${label}: id ${ref} matches several players — pick the right one in setup.`);
                continue;
            }
            const player = matches[0];
            if (seen.has(player.id)) {
                problems.push(`${player.name} was listed twice; kept only the first.`);
                continue;
            }
            seen.add(player.id);
            team.push(player);
            const goalCount = parseCount(g, 'goals', player.name);
            const assistCount = parseCount(a, 'assists', player.name);
            if (goalCount > 0) goals[player.id] = goalCount;
            if (assistCount > 0) assists[player.id] = assistCount;
        }
        return team;
    };

    const teamA = parseTeam(rawA, TEAM_NAMES.A);
    const teamB = parseTeam(rawB, TEAM_NAMES.B);

    const rawDate = params.get('date');
    let date = localToday();
    if (rawDate) {
        if (isValidDate(rawDate)) date = rawDate;
        else problems.push(`Ignored date "${rawDate}"; using today.`);
    }

    return { date, teamA, teamB, goals, assists, comments: params.get('note') ?? '', problems };
}

/** Keep only the counts of players who are still on a team (setup can remove players). */
export function countsForTeams(counts: Record<string, number>, teams: Player[][]): Record<string, number> {
    const ids = new Set(teams.flat().map((p) => p.id));
    return Object.fromEntries(Object.entries(counts).filter(([id]) => ids.has(id)));
}

/** "Tue 1. 12. 2026" style label for a YYYY-MM-DD date. */
export function formatMatchDate(date: string): string {
    return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
        weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric',
    });
}
