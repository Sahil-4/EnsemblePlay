export const ROOM_CODE_LENGTH = 8;

/**
 * Finds the room code in pasted text: a bare code, an `ensembleplay://room/<code>`
 * link, or a whole invite message (see `buildInviteMessage`), in any letter case.
 * Returns it in upper case, or null when the text holds no complete code.
 */
export function extractRoomCode(raw: string): string | null {
  const match =
    raw.match(/ensembleplay:\/\/room\/([a-z0-9]+)/i) ?? raw.match(/room code:\s*([a-z0-9]+)/i);
  const cleaned = (match ? match[1] : raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned.length === ROOM_CODE_LENGTH ? cleaned : null;
}
