# Umelka Stats

Stats for a casual weekly football group: every match splits the players into two teams, and the app records the score and who scored or assisted, then derives leaderboards from that.

## Language

### Matches

**Match**:
One game on one evening between **Team A** and **Team B**, with a final score and per-player goals and assists.
_Avoid_: Game, session

**Board**:
The whiteboard where the score (and usually the scorers) is tallied by hand during a **Match**; the original record of what happened.
_Avoid_: Tabule, scoreboard

**Nickname**:
The name a player goes by on the **Board** (e.g. "Hanys", "Stary", "Vladko"), usually not derivable from their real name. Used to match what's written on the **Board** to a player.
_Avoid_: Alias, handle, board name

**Board photo**:
A photo of the **Board** taken at the end of a **Match**, attached to that match as evidence for its recorded score.
_Avoid_: Match image, picture, attachment

**Board draft**:
A **Match** read off a **Board photo** by Claude (teams, goals, assists, date) and handed over as a link that opens the add-match flow pre-filled. Not saved until a logged-in person reviews it and saves it in the app.
_Avoid_: Prefill, parsed match, import

### Seasons

**Hidden stats**:
The stretch before a season finale when standings are deliberately scrambled so nobody knows the real order until the last match.
_Avoid_: Masked mode, secret mode

**Feature flag**:
A named on/off switch for a temporary, app-wide feature (**Hidden stats**, the winter theme, the goat easter egg), stored in the database so it can be flipped without a deploy. Some flags carry a setting, such as which player the goat easter egg targets.
_Avoid_: Toggle, setting, config

### Admin

**Admin console**:
An unlisted page where any logged-in user flips the **Feature flags** and sees the **App traffic**. There is no separate admin role: being able to log in is the permission.
_Avoid_: Admin panel, settings page

**App traffic**:
How many people open the app and which pages they look at, as counted by Vercel Web Analytics: visitors, pageviews, visits over time, top pages and device type over the last 24 hours, 7 days or 30 days (Vercel keeps only about a month of data on the current plan).
_Avoid_: Stats, analytics, usage stats (in this app "stats" always means football stats)

## Relationships

- A **Match** is first tallied on the **Board**, then transcribed into the app
- A **Match** has at most one **Board photo**; taking a new one replaces the old
- A **Board photo** belongs to exactly one **Match**
- A **Match**'s score is always the sum of its players' goals; when the **Board**'s team tally disagrees, the player rows win and the tally is noted in the **Match** comment
- A **Board draft** never saves a **Match** by itself; the **Board photo** is attached in the app when the draft is saved
- A player can have several **Nicknames** (spellings vary with whoever holds the chalk); a **Nickname** belongs to exactly one player, ignoring case and accents
- A **Board photo** is optional: it can be attached when the **Match** is saved or any time later
- **Hidden stats**, the winter theme and the goat easter egg are each one **Feature flag**; the winter theme is a single flag covering every winter visual
- Until **Feature flags** have loaded (or if loading fails), **Hidden stats** counts as on and the other two as off, so real standings never flash on screen
- During **Hidden stats**, **Board photos** are still collected but not shown, since they'd reveal the real tallies
- **Hidden stats** does not affect **App traffic**: visit counts say nothing about the standings
- **App traffic** counts visits, not people in the group: one player on a phone and a laptop counts as two visitors

## Example dialogue

> **Dev:** "Someone says the 7:6 from last Thursday was really 6:6 — what do we check?"
> **Domain expert:** "Open that **Match**'s **Board photo** and compare it with what was transcribed."
