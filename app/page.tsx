'use client';

import Dashboard from "@/app/components/Dashborad";
import {useSeason} from "@/app/context/SeasonContext";

export default function HomePage() {
    const { seasonId, loaded } = useSeason();

    // The current season is picked automatically once the season list arrives
    if (!seasonId) {
        return (
            <div className="p-10 text-center text-muted">
                {loaded ? "Couldn't load the seasons. Try reloading the page." : "Loading the league…"}
            </div>
        );
    }

  return (
      <div>
        <Dashboard />
      </div>
  );
}
