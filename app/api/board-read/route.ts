// Board read: send a Board photo to Claude and get back what's written on it (names, goals, assists,
// the team tally). Claude never picks players: the review screen matches names to players by nickname.
// See docs/adr/0001-read-the-board-in-the-app.md.
//
// Callers must send their Supabase access token, like /api/analytics; any logged-in user may read a board.
// ANTHROPIC_API_KEY is server-only and never reaches the browser.

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
    MAX_COUNT,
    sanitizeBoardRead,
    type BoardReadErrorCode,
    type BoardReadResponse,
} from '@/app/utils/boardRead';

export const dynamic = 'force-dynamic';
// Opus counting tallies carefully can take a while
export const maxDuration = 300;

const MODEL = 'claude-opus-5-5';
// Base64 of a ≤2000px JPEG is well under this; anything bigger isn't from our client
const MAX_IMAGE_CHARS = 6_000_000;

const fail = (error: BoardReadErrorCode, message: string, status: number) =>
    NextResponse.json<BoardReadResponse>({ error, message }, { status });

const SYSTEM = `You read photos of the whiteboard a casual weekly football group tallies its matches on, and transcribe it exactly. You only read: you never decide who a player is beyond naming which known nickname a board name is.

Typical layout:
- Top: two rows of tally marks, BAREVNÍ and ZELENÍ: the team scores.
- Below: a table per team: a header with the team name and G / A columns, then one row per player: nickname, goal marks, assist marks. Every player who played has a row, even with no marks.
- BAREVNÍ is teamA, ZELENÍ is teamB. Go by the team heading, not by left/right position.

Reading rules:
- Tally marks are usually grouped in fives: four strokes and a fifth drawn across them. Counts may also be written as numerals.
- Dark smeared patches are erased marks; don't count them.
- Follow the horizontal row lines: marks can sag into the next row or continue on the line below (for example a long assist tally ending under the next player's row).
- Count every tally twice. If the two counts differ, count a third time, use your best count and say in that row's doubt what was uncertain and which counts you got.
- Never change a player's count to make it agree with the team tally. Report the team tally separately as you read it.
- A team's assists should not exceed its goals; if they do, recount, and if they still do, add a note.

Names:
- boardName is the name exactly as written (keep the board's spelling and capitals).
- nickname is the known nickname from the list you are given that this board name is, ignoring case, accents and spaces, or null when it is none of them. Use the list to help read handwriting, but don't force a match: if a smudged name could be two known nicknames, pick the likelier one and say so in doubt; if it is clearly a name not on the list, use null.
- doubt is null when the row is clear.

If the photo isn't a match board, set isBoard to false and leave the teams empty. Put anything else the person checking should know (for example "top tally partly erased") in notes, briefly. Counts are 0–${MAX_COUNT}.`;

const ROW_SCHEMA = {
    type: 'object',
    properties: {
        boardName: { type: 'string' },
        nickname: { type: ['string', 'null'] },
        goals: { type: 'integer' },
        assists: { type: 'integer' },
        doubt: { type: ['string', 'null'] },
    },
    required: ['boardName', 'nickname', 'goals', 'assists', 'doubt'],
    additionalProperties: false,
} as const;

const READ_SCHEMA = {
    type: 'object',
    properties: {
        isBoard: { type: 'boolean' },
        teamA: { type: 'array', items: ROW_SCHEMA },
        teamB: { type: 'array', items: ROW_SCHEMA },
        tallyA: { type: ['integer', 'null'] },
        tallyB: { type: ['integer', 'null'] },
        notes: { type: 'array', items: { type: 'string' } },
    },
    required: ['isBoard', 'teamA', 'teamB', 'tallyA', 'tallyB', 'notes'],
    additionalProperties: false,
};

export async function POST(request: NextRequest) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const accessToken = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!supabaseUrl || !supabaseKey || !accessToken) return fail('unauthorized', 'Not logged in.', 401);

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) return fail('unauthorized', 'Not logged in.', 401);

    const body = await request.json().catch(() => null);
    const image = body?.image;
    if (typeof image !== 'string' || image.length === 0 || image.length > MAX_IMAGE_CHARS || !/^[A-Za-z0-9+/=]+$/.test(image)) {
        return fail('bad_request', 'Send the photo as a base64 JPEG in "image".', 400);
    }

    if (!process.env.ANTHROPIC_API_KEY) {
        return fail(
            'not_configured',
            "Reading boards isn't set up: add ANTHROPIC_API_KEY to the Vercel project and redeploy.",
            503,
        );
    }

    const { data: players, error: playersError } = await supabase.from('players').select('nicknames');
    if (playersError) return fail('upstream', `Couldn't load the player list: ${playersError.message}`, 502);
    const nicknames = [...new Set((players ?? []).flatMap((p: { nicknames: string[] | null }) => p.nicknames ?? []))]
        .sort((a, b) => a.localeCompare(b));

    const client = new Anthropic();
    try {
        const message = await client.beta.messages
            .stream({
                model: MODEL,
                max_tokens: 32000,
                betas: ['server-side-fallback-2026-07-01'],
                fallbacks: 'default',
                thinking: { type: 'adaptive' },
                output_config: { effort: 'high', format: { type: 'json_schema', schema: READ_SCHEMA } },
                system: SYSTEM,
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
                            {
                                type: 'text',
                                text: `Known nicknames: ${nicknames.join(', ') || '(none yet)'}\n\nRead this board.`,
                            },
                        ],
                    },
                ],
            })
            .finalMessage();

        if (message.stop_reason === 'refusal') {
            return fail('upstream', 'Claude declined to read this photo. Enter the match by hand.', 502);
        }
        if (message.stop_reason === 'max_tokens') {
            return fail('upstream', 'The read was cut off. Try again.', 502);
        }
        const text = message.content.find((b) => b.type === 'text');
        if (!text || text.type !== 'text') return fail('upstream', 'Claude returned no reading.', 502);

        let raw: unknown;
        try {
            raw = JSON.parse(text.text);
        } catch {
            return fail('upstream', 'Claude returned a reading that could not be parsed. Try again.', 502);
        }
        const read = sanitizeBoardRead(raw, nicknames);
        if (!read.isBoard || (read.teamA.length === 0 && read.teamB.length === 0)) {
            return fail('not_a_board', "This doesn't look like the match board. Pick the board photo.", 422);
        }
        return NextResponse.json<BoardReadResponse>({ read });
    } catch (err) {
        if (err instanceof Anthropic.AuthenticationError) {
            return fail('not_configured', 'ANTHROPIC_API_KEY is invalid or expired. Create a new key and update the env var.', 503);
        } else if (err instanceof Anthropic.RateLimitError) {
            return fail('upstream', 'Claude is busy right now. Try again in a minute.', 502);
        } else if (err instanceof Anthropic.APIError) {
            console.error('Board read failed', err.status, err.message);
            return fail('upstream', `Claude request failed (${err.status ?? 'network'}).`, 502);
        }
        console.error('Board read failed', err);
        return fail('upstream', 'Reading the board failed.', 502);
    }
}
