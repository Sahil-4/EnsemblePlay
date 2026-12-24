import { extractRoomCode } from "../../src/lib/extractRoomCode.ts";
import { buildInviteMessage } from "../../src/lib/shareInvite.ts";

describe("extractRoomCode", () => {
  it.each([
    ["a plain code", "5GXVTI1B"],
    ["a code with spaces around it", "  5GXVTI1B\n"],
    ["a code split in two", "5GXV TI1B"],
    ["a link", "ensembleplay://room/5GXVTI1B"],
    ["a link inside other text", "join me: ensembleplay://room/5GXVTI1B now"],
    ["the whole invite message", buildInviteMessage("5GXVTI1B")],
    ["only the first line of the invite", buildInviteMessage("5GXVTI1B").split("\n")[0]],
    ["lower case", "5gxvti1b"],
    ["a lower-case link", "ensembleplay://room/5gxvti1b"],
    ["a lower-case invite message", buildInviteMessage("5GXVTI1B").toLowerCase()],
  ])("reads %s", (_case, text) => {
    expect(extractRoomCode(text)).toBe("5GXVTI1B");
  });

  it.each([
    ["empty text", ""],
    ["a code that is too short", "5GXVTI1"],
    ["a code that is too long", "5GXVTI1BX"],
    ["a sentence", "are we still watching tonight?"],
    ["another website", "https://example.com/room/5GXVTI1B"],
    ["a link with a broken code", "ensembleplay://room/5GXV"],
    ["an invite with a broken code", "Room code: 5GXV"],
  ])("returns null for %s", (_case, text) => {
    expect(extractRoomCode(text)).toBeNull();
  });
});
