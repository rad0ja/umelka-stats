import { Player, Match, PlayerStat, PlayerTotals } from "@/app/types";
import { maskName } from "@/app/utils/statsMask";

export function getPlayerName(players: Player[], id: string): string {
    return maskName(players.find((p) => p.id === id)?.name || 'Unknown');
}

export function getTrophy(index: number): string {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return '';
}

export const getLastMatch = (matches: Match[]): Match | null => {
    if (!matches.length) return null;
    return [...matches].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )[0];
}

// Older seasons (Umelka 2025, Salovka 2025/26) were recorded without assists at all.
// Decided from the data rather than season ids, so it needs no upkeep. A season whose
// first match had no assists counts as "not recorded" until one shows up.
export const assistsNotRecorded = (matches: Pick<Match, 'assists'>[]): boolean =>
    matches.length > 0 &&
    !matches.some((m) => Object.values(m.assists ?? {}).some((n) => Number(n) > 0));

// Per-game / ratio stats only include players with more than this many matches,
// so e.g. a single won match doesn't put someone on top with a 100% win ratio.
export const MIN_MATCHES_FOR_RATIOS = 5;

export const getQualifiedPlayerIds = (appearances: Record<string, number>) => Object.keys(appearances)
    .filter((id) => appearances[id] > MIN_MATCHES_FOR_RATIOS);

export const getSortedStats =(stats: Record<string, number>) => Object.entries(stats)
    .sort((a, b) => b[1] - a[1]);

// Every match except those of the most recent match day: the season as it stood a round ago.
export const getMatchesBeforeLastMatchDay = <T extends Pick<Match, 'date'>>(matches: T[]): T[] => {
    const lastDay = matches.reduce((latest, m) => (m.date > latest ? m.date : latest), '');
    return matches.filter((m) => m.date < lastDay);
}

// Table position per player, highest score first. Equal scores share a position (1, 2, 2, 4).
export const getPositions = (scores: Record<string, number>): Record<string, number> => {
    const positions: Record<string, number> = {};
    const sorted = getSortedStats(scores);
    sorted.forEach(([id, score], index) => {
        const tiedWithPrevious = index > 0 && sorted[index - 1][1] === score;
        positions[id] = tiedWithPrevious ? positions[sorted[index - 1][0]] : index + 1;
    });
    return positions;
}

export const getCanadianPoints = ({ goals, assists }: Pick<PlayerTotals, 'goals' | 'assists'>): Record<string, number> =>
    Object.fromEntries(Object.keys(goals).map((id) => [id, (goals[id] || 0) + (assists[id] || 0)]));

// Unrounded per-match average of a stat, for players with enough matches to be ranked by it
export const getPerMatchScores = (stat: Record<string, number>, appearances: Record<string, number>): Record<string, number> =>
    Object.fromEntries(getQualifiedPlayerIds(appearances).map((id) => [id, (stat[id] || 0) / appearances[id]]));

export function getStatRankSubtitle(
    players: PlayerStat[],
    targetPlayer: PlayerStat,
    stat: 'goals' | 'wins' | 'matchesPlayed',
): string {
    const sorted = [...players].sort((a, b) => b[stat] - a[stat]);
    const rank = sorted.findIndex(p => p.name === targetPlayer.name) + 1;

    if (rank === 1) return 'GOAT';
    if (rank > 1 && rank <= 5) return 'GOOD';
    return 'ZABER';
}