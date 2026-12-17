// Browser side of the Board read: the photo's capture date, and the call to /api/board-read.
import exifr from "exifr";
import { supabase } from "@/lib/supabase";
import { shrinkPhoto } from "@/app/utils/boardPhoto";
import type { BoardRead, BoardReadResponse } from "@/app/utils/boardRead";

/**
 * The day the photo was taken (YYYY-MM-DD, the phone's local time), from its EXIF data. Must run on the
 * original file: re-encoding drops EXIF. Null when the photo doesn't say (screenshots, some chat apps).
 */
export async function photoTakenDate(file: File): Promise<string | null> {
    try {
        const exif = await exifr.parse(file, ['DateTimeOriginal', 'CreateDate']);
        const taken: unknown = exif?.DateTimeOriginal ?? exif?.CreateDate;
        if (!(taken instanceof Date) || Number.isNaN(taken.getTime())) return null;
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${taken.getFullYear()}-${pad(taken.getMonth() + 1)}-${pad(taken.getDate())}`;
    } catch {
        return null;
    }
}

const toBase64 = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
        reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the photo."));
        reader.readAsDataURL(blob);
    });

/** Send the photo to Claude. Throws with a message for the person when the read fails. */
export async function readBoardPhoto(file: File): Promise<BoardRead> {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Not logged in.');

    const image = await toBase64(await shrinkPhoto(file));
    const res = await fetch('/api/board-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image }),
    });
    const body: BoardReadResponse | null = await res.json().catch(() => null);
    if (body && 'read' in body) return body.read;
    throw new Error(body?.message ?? `Reading the board failed (HTTP ${res.status}).`);
}
