import { readyDescription, readySummary } from "../../src/lib/readySummary.ts";
import { shortenMiddle, sourceTitle } from "../../src/lib/sourceTitle.ts";
import { uniqueBy } from "../../src/lib/uniqueBy.ts";
import type { ViewerData } from "../../src/types/socket.types.ts";

const viewer = (displayName: string, isReady: boolean) =>
  ({ socketId: displayName, displayName, isReady }) as ViewerData;

describe("readySummary", () => {
  const viewers = [viewer("Mira", true), viewer("Jo", false), viewer("Sam", false)];

  it("counts who is ready", () => {
    expect(readySummary(viewers)).toBe("1 of 3 ready");
    expect(readySummary([])).toBe("0 of 0 ready");
  });

  it("names everyone with their state for screen readers", () => {
    expect(readyDescription(viewers)).toBe(
      "People, 1 of 3 ready. Mira ready, Jo not ready, Sam not ready"
    );
  });
});

describe("shortenMiddle", () => {
  it("leaves a text that fits alone", () => {
    expect(shortenMiddle("film.mp4", 8)).toBe("film.mp4");
  });

  it("fits a long one and keeps the file ending", () => {
    const short = shortenMiddle(`${"a".repeat(56)}.mp4`, 40);
    expect(short).toHaveLength(40);
    expect(short).toContain("…");
    expect(short.endsWith(".mp4")).toBe(true);
  });
});

describe("sourceTitle", () => {
  it.each([
    ["film.mp4", null, "film.mp4"],
    [null, "https://example.com/a/my%20film.mp4?token=1#t", "my film.mp4"],
    [null, "https://example.com/", "example.com"],
    [null, "https://example.com?v=1", "example.com"],
    [null, "https://example.com/100%.mp4", "100%.mp4"],
    [null, null, null],
  ])("label %s and link %s give %s", (label, remoteURL, title) => {
    expect(sourceTitle(label, remoteURL)).toBe(title);
  });
});

describe("uniqueBy", () => {
  it("keeps the first of each key in order", () => {
    const items = [
      { id: "a", n: 1 },
      { id: "b", n: 2 },
      { id: "a", n: 3 },
    ];
    expect(uniqueBy(items, (item) => item.id)).toEqual([items[0], items[1]]);
  });
});
