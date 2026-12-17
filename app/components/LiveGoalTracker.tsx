
import { useState } from 'react';
import { Player } from "@/app/types";
import { TEAM_EMOJI, TEAM_NAMES } from "@/app/utils/teamNames";

type Props = {
    teamA: Player[];
    teamB: Player[];
    // Counts from a board draft, to check and correct instead of clicking them in
    initialGoals?: Record<string, number>;
    initialAssists?: Record<string, number>;
    onFinish: (goals: Record<string, number>, assists: Record<string, number>) => void;
};

export default function LiveGoalTracker({ teamA, teamB, initialGoals, initialAssists, onFinish }: Props) {
    const [goals, setGoals] = useState<Record<string, number>>(initialGoals ?? {});
    const [assists, setAssists] = useState<Record<string, number>>(initialAssists ?? {});
    const fromDraft = initialGoals !== undefined;

    const addGoal = (id: string) =>
        setGoals(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

    const addAssist = (id: string) =>
        setAssists(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

    const removeGoal = (id: string) =>
        setGoals(prev => ({ ...prev, [id]: (prev[id] || 0) - 1 }));

    const removeAssist = (id: string) =>
        setAssists(prev => ({ ...prev, [id]: (prev[id] || 0) - 1 }));

    const totalA = teamA.reduce((sum: number, p: Player) => sum + (goals[p.id] || 0), 0);
    const totalB = teamB.reduce((sum: number, p: Player) => sum + (goals[p.id] || 0), 0);

    return (
        <div className="p-4">
            <h2 className="font-bold text-xl mb-2">🎯 Live Goal Tracker</h2>
            {fromDraft && (
                <p className="text-sm text-muted mb-2">📸 Goals and assists are pre-filled from the board photo — compare them with the board and fix any that are off.</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[{ label: TEAM_NAMES.A, team: teamA }, { label: TEAM_NAMES.B, team: teamB }].map(({ label, team }) => (
                    <div key={label}>
                        <h3 className="font-semibold mb-2">{label}</h3>
                        {team.map((p: Player) => (
                            <div key={p.id} className="mb-3">
                                {p.name}
                                <button
                                    onClick={() => addGoal(p.id)}
                                    className="w-4/5 bg-pitch text-white font-semibold py-2 rounded-md"
                                >
                                    Goals ({goals[p.id] || 0})
                                </button>
                                <button
                                    onClick={() => removeGoal(p.id)}
                                    className="w-1/5 bg-red-card text-white font-semibold py-2 rounded-md"
                                >
                                    -
                                </button>

                                <button
                                    onClick={() => addAssist(p.id)}
                                    className="w-4/5 bg-bib text-ink font-semibold py-2 rounded-md"
                                >
                                    Assists ({assists[p.id] || 0})
                                </button>
                                <button
                                    onClick={() => removeAssist(p.id)}
                                    className="w-1/5 bg-red-card text-white font-semibold py-2 rounded-md"
                                >
                                    -
                                </button>
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            <div className="mt-4 text-center font-bold">
                {TEAM_EMOJI.A} {totalA} : {totalB} {TEAM_EMOJI.B}
            </div>

            <button
                onClick={() => onFinish(goals, assists)}
                className="mt-4 w-full bg-pitch text-white font-semibold py-2 rounded"
            >
                ✅ Finish Match
            </button>
        </div>
    );
}
