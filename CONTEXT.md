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

**Board photo**:
A photo of the **Board** taken at the end of a **Match**, attached to that match as evidence for its recorded score.
_Avoid_: Match image, picture, attachment

### Seasons

**Hidden stats**:
The stretch before a season finale when standings are deliberately scrambled so nobody knows the real order until the last match.
_Avoid_: Masked mode, secret mode

**Feature flag**:
A named on/off switch for a temporary, app-wide feature (**Hidden stats**, the winter theme, the goat easter egg), stored in the database so it can be flipped without a deploy. Some flags carry a setting, such as which player the goat easter egg targets.
_Avoid_: Toggle, setting, config

**Admin console**:
An unlisted page where any logged-in user flips the **Feature flags**. There is no separate admin role: being able to log in is the permission.
_Avoid_: Admin panel, settings page

## Relationships

- A **Match** is first tallied on the **Board**, then transcribed into the app
- A **Match** has at most one **Board photo**; taking a new one replaces the old
- A **Board photo** belongs to exactly one **Match**
- A **Board photo** is optional: it can be attached when the **Match** is saved or any time later
- **Hidden stats**, the winter theme and the goat easter egg are each one **Feature flag**; the winter theme is a single flag covering every winter visual
- Until **Feature flags** have loaded (or if loading fails), **Hidden stats** counts as on and the other two as off, so real standings never flash on screen
- During **Hidden stats**, **Board photos** are still collected but not shown, since they'd reveal the real tallies

## Example dialogue

> **Dev:** "Someone says the 7:6 from last Thursday was really 6:6 — what do we check?"
> **Domain expert:** "Open that **Match**'s **Board photo** and compare it with what was transcribed."
