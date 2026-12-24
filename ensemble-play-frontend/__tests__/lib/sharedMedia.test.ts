import { findLink, isYouTubeLink, parseSharedMedia } from "../../src/lib/sharedMedia.ts";

const file = (uri: string) => `ensembleplay-media://file?uri=${encodeURIComponent(uri)}`;
const text = (shared: string) => `ensembleplay-media://text?text=${encodeURIComponent(shared)}`;

describe("parseSharedMedia", () => {
  it.each([
    null,
    "ensembleplay://room/ABCD1234",
    "https://example.com/film.mp4",
    "ensembleplay-media://other?uri=content%3A%2F%2Fa",
  ])("ignores %s", (link) => {
    expect(parseSharedMedia(link ?? "")).toBeNull();
  });

  it("reads a file, whatever characters its address has", () => {
    const uri = "content://media/document/primary%3AMovies%2FÜber & 100%.mp4?a=b&c=d#e";
    expect(parseSharedMedia(file(uri))).toEqual({ kind: "file", uri });
  });

  it.each([
    ["no address", "ensembleplay-media://file"],
    ["an empty address", "ensembleplay-media://file?uri="],
    ["a damaged address", "ensembleplay-media://file?uri=%E0%A4%A"],
    ["a file path", file("file:///data/data/com.ensembleplay/x.mp4")],
    ["a web address", file("https://example.com/film.mp4")],
  ])("rejects a file with %s", (_what, link) => {
    expect(parseSharedMedia(link)).toEqual({ kind: "error", message: "Can't share this file" });
  });

  it("takes the first link from shared text", () => {
    const shared = "My film\nhttps://example.com/film.mp4?a=1&b=2 and http://other.com/x.mp4";
    expect(parseSharedMedia(text(shared))).toEqual({
      kind: "link",
      url: "https://example.com/film.mp4?a=1&b=2",
    });
  });

  it.each([
    ["no text", "ensembleplay-media://text"],
    ["text without a link", text("Watch this tonight, example.com")],
    ["another kind of link", text("ftp://example.com/film.mp4")],
    ["damaged text", "ensembleplay-media://text?text=%"],
  ])("says so when there is no link: %s", (_what, link) => {
    expect(parseSharedMedia(link)).toEqual({
      kind: "error",
      message: "No link found in what you shared",
    });
  });

  it("does not accept YouTube links yet", () => {
    expect(parseSharedMedia(text("Funny https://youtu.be/dQw4w9WgXcQ?si=x"))).toEqual({
      kind: "error",
      message: "YouTube links aren't supported yet",
    });
  });
});

describe("findLink", () => {
  it.each([
    ["Look: https://a.com/x.mp4.", "https://a.com/x.mp4"],
    ["(see https://a.com/x.mp4)", "https://a.com/x.mp4"],
    ["[film](https://a.com/x.mp4)!", "https://a.com/x.mp4"],
    ["https://a.com/film_(2020).mp4", "https://a.com/film_(2020).mp4"],
    ["<https://a.com/x.mp4>", "https://a.com/x.mp4"],
    ['"HTTPS://a.com/x.mp4"', "HTTPS://a.com/x.mp4"],
    ["https://. then https://a.com/x.mp4", "https://a.com/x.mp4"],
  ])("%s", (shared, link) => {
    expect(findLink(shared)).toBe(link);
  });
});

describe("isYouTubeLink", () => {
  it.each([
    "https://youtube.com/watch?v=1",
    "https://www.youtube.com/watch?v=1",
    "http://m.youtube.com/shorts/1",
    "https://music.youtube.com:443/watch?v=1",
    "HTTPS://WWW.YouTube.com/watch?v=1",
    "https://youtu.be/1",
    "https://www.youtube-nocookie.com/embed/1",
    "https://user@youtube.com/watch?v=1",
    "  https://youtu.be/1  ",
  ])("yes: %s", (url) => expect(isYouTubeLink(url)).toBe(true));

  it.each([
    "https://notyoutube.com/x.mp4",
    "https://youtube.com.example.org/x.mp4",
    "https://example.com/youtube.com/x.mp4",
    "https://example.com/?from=https://youtu.be/1",
    "youtube",
    "",
  ])("no: %s", (url) => expect(isYouTubeLink(url)).toBe(false));
});
