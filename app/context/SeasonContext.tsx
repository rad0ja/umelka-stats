// context/SeasonContext.tsx
"use client";
import {createContext, useContext, useEffect, useState} from "react";
import { supabase } from "@/lib/supabase";

export type Season = {
    id: string;
    name: string;
    startDate: string; // YYYY-MM-DD
    endDate: string | null; // YYYY-MM-DD, null = open-ended
};

type SeasonContextType = {
    seasonId: string | null;
    setSeasonId: (id: string) => void;
    seasons: Season[]; // newest first
    loaded: boolean;   // the seasons request has finished (successfully or not)
};

const SeasonContext = createContext<SeasonContextType | undefined>(undefined);

// Today's date in local time as YYYY-MM-DD, comparable with seasons.start_date
const todayLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// The latest season that has already started, else the oldest one (only upcoming seasons exist)
const currentSeasonId = (seasons: Season[]) => {
    const today = todayLocal();
    return (seasons.find((s) => s.startDate <= today) ?? seasons[seasons.length - 1])?.id ?? null;
};

// The season a match played on `date` (YYYY-MM-DD) belongs to: it has started by then and, when it has an
// end date, not ended yet. Overlaps go to the latest start. Null when no season covers the date.
export const seasonForDate = (seasons: Season[], date: string): Season | null =>
    seasons
        .filter((s) => s.startDate <= date && (!s.endDate || s.endDate >= date))
        .reduce<Season | null>((best, s) => (!best || s.startDate > best.startDate ? s : best), null);

export function SeasonProvider({ children }: { children: React.ReactNode }) {
    const [seasonId, setSeasonId] = useState<string | null>(null);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        // A returning visitor's choice applies at once, without waiting for the season list
        const stored = localStorage.getItem("seasonId");
        if (stored) setSeasonId(stored);

        const fetchSeasons = async () => {
            const { data, error } = await supabase
                .from("seasons")
                .select("id, name, start_date, end_date")
                .order("start_date", { ascending: false });
            if (error) {
                console.error("Failed to load seasons:", error);
                setLoaded(true);
                return;
            }
            // ids are numeric in the DB but the rest of the app keeps seasonId as a string
            const list = (data ?? []).map((s) => ({ id: String(s.id), name: s.name, startDate: s.start_date, endDate: s.end_date }));
            setSeasons(list);
            // First visit (or a stored season that no longer exists): open the current season
            if (!stored || !list.some((s) => s.id === stored)) setSeasonId(currentSeasonId(list));
            setLoaded(true);
        };
        fetchSeasons();
    }, []);

    useEffect(() => {
        if (seasonId) {
            localStorage.setItem("seasonId", seasonId);
        }
    }, [seasonId]);

    return (
        <SeasonContext.Provider value={{ seasonId, setSeasonId, seasons, loaded }}>
            {children}
        </SeasonContext.Provider>
    );
}

export function useSeason() {
    const ctx = useContext(SeasonContext);
    if (!ctx) throw new Error("useSeason must be used within SeasonProvider");
    return ctx;
}
