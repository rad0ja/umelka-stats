// The two sides of every match. In the DB `team_a` is always Barevni and `team_b` Zeleni
// (the board-draft link uses the same order: `a` = Barevni, `b` = Zeleni).
// Use these everywhere a team is labelled so the screens never disagree.
export const TEAM_NAMES = { A: 'Barevni', B: 'Zeleni' } as const;
export const TEAM_EMOJI = { A: '🎨', B: '🟢' } as const;

export type TeamSide = keyof typeof TEAM_NAMES;

export const teamName = (side: TeamSide) => TEAM_NAMES[side];
export const otherSide = (side: TeamSide): TeamSide => (side === 'A' ? 'B' : 'A');
