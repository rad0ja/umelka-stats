# Read the board in the app, not through an import API

Board photos are read inside the app: the logged-in person picks the photo on `/add-match`, a server route sends it to the Claude API, and the add-match flow opens pre-filled with the photo already attached. One tap on Save is still the only check before a **Match** is published. We chose this over a token-authenticated import API (`POST /api/matches/import` with pending matches and a confirm step) because the board is read on a phone in claude.ai 99% of the time, and claude.ai can't reliably send the photo bytes anywhere or keep a token secret, so the photo would still need a manual step. Reading in the app keeps the photo on the device until Save.

## Considered Options

- **Import API + pending matches** (spec of 2026-12-17): built for Claude Code on the desktop; needs a bearer token, a `pending` status that every stat must exclude, and confirm/discard endpoints. Doesn't fit the phone reader.
- **Google Drive drop + Muse (Meta AI agent) finishing the save**: two more systems and a third-party agent with write access to the group's data; same photo-transfer problem from claude.ai.
- **Keep the claude.ai link, smoother photo attach**: smallest change, but not "everything in one go".

## Consequences

- No unreviewed match is ever stored, so there is no pending state to hide from public pages.
- Needs an `ANTHROPIC_API_KEY` on Vercel and costs a few cents per read.
- The reading rules move from the `board-draft` skill into a prompt in the repo; the skill stays as a fallback.

## Design settled in the same session (2026-12-17/18)

- **Review screen:** every Board draft (photo read or claude.ai link) opens one dedicated review screen instead of setup → tracker → summary: photo on top (zoomable; an "attach photo" slot for link drafts), both teams as board name → player / G / A rows with unsure rows highlighted and explained, score computed from the rows, a `Board tally: A:B` comment added automatically when the top tally disagrees, date, duplicate-date warning, comment, jersey player (manual). Counts are editable in place, and rows can be moved to the other team, removed or added there, so there is no round trip through the setup screen. Save is disabled until every row has a player. The three-step flow stays for live and manual entry.
- **Reading vs matching:** Claude (Opus 5.5, `claude-opus-5-5`) gets the known nicknames only as spelling help and returns, per row, the text it sees, the known nickname it reads it as (if any), counts and any doubt. The code maps nickname → player with the database's normalization; Claude never returns player ids.
- **Unknown names:** a dropdown of existing players (last-10-match regulars first) plus "+ Add player" opening `/players-manager` in a new tab and refreshing on return. The board text becomes the picked player's nickname on Save, never earlier. Changing an already matched row writes no nickname.
- **Date:** the photo's EXIF capture time (read before re-encoding strips it), in Europe/Prague, else today; editable. An existing match on that date is a warning, not a block.
- **Failure:** "Couldn't read the board" with Try again / Enter by hand; manual entry keeps the photo selected for upload.
- **Route:** server route guarded by the caller's Supabase access token, like `/api/analytics`; no extra rate limit.
- **Season:** fixed separately: a match is filed into the season its date falls in (`seasonForDate`), on the review screen and in `LiveMatchSummary` alike, instead of the old hardcoded `season_id: 10`.
