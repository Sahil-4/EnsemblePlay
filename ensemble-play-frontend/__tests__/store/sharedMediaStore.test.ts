import { useSharedMediaStore, type SharedMedia } from "../../src/store/sharedMediaStore.ts";

const LINK: SharedMedia = { kind: "link", url: "https://example.com/film.mp4" };
const FILE: SharedMedia = {
  kind: "file",
  file: { uri: "content://film", label: "film.mp4", sizeBytes: 42 },
};
const store = () => useSharedMediaStore.getState();

beforeEach(() => store().clearMedia());

describe("sharedMediaStore", () => {
  it("keeps media until it is cleared", () => {
    expect(store().media).toBeNull();
    store().setMedia(FILE);
    expect(store().media).toBe(FILE);
    store().clearMedia();
    expect(store().media).toBeNull();
  });

  it("replaces older media with newer", () => {
    store().setMedia(FILE);
    store().setMedia(LINK);
    expect(store().media).toBe(LINK);
  });

  it("asks for the name again for new media only", () => {
    store().setMedia(FILE);
    store().setNameAsked();
    expect(store().nameAsked).toBe(true);
    store().setMedia(LINK);
    expect(store().nameAsked).toBe(false);
  });
});
