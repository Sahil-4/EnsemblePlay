import { act, cleanup, renderHook } from "@testing-library/react-native";
import { Linking, NativeModules } from "react-native";
import Toast from "react-native-toast-message";

import { useSharedMediaLinks } from "../../src/hooks/useSharedMediaLinks.ts";
import { useSharedMediaStore } from "../../src/store/sharedMediaStore.ts";

const getInfo = jest.fn();
let onUrl: (event: { url: string }) => void = () => {};
const remove = jest.fn();

const fileLink = (uri: string) => `ensembleplay-media://file?uri=${encodeURIComponent(uri)}`;
const textLink = (text: string) => `ensembleplay-media://text?text=${encodeURIComponent(text)}`;
// Not awaited: a file may still be read when the next one arrives.
const receive = (url: string) =>
  act(async () => {
    onUrl({ url });
  });
const media = () => useSharedMediaStore.getState().media;
const toasts = () => jest.mocked(Toast.show).mock.calls.map(([options]) => options.text1);

beforeEach(() => {
  jest.clearAllMocks();
  useSharedMediaStore.getState().clearMedia();
  NativeModules.SharedFile = { getInfo };
  getInfo.mockResolvedValue({ name: "film.mp4", size: 42 });
  jest.spyOn(Toast, "show").mockImplementation(() => {});
  jest.spyOn(Linking, "getInitialURL").mockResolvedValue(null);
  jest.spyOn(Linking, "addEventListener").mockImplementation((_event, listener) => {
    onUrl = listener;
    return { remove } as unknown as ReturnType<typeof Linking.addEventListener>;
  });
});

afterEach(async () => {
  await cleanup();
});

describe("useSharedMediaLinks", () => {
  it("takes the link that started the app", async () => {
    jest.mocked(Linking.getInitialURL).mockResolvedValue(textLink("Hi https://a.com/x.mp4"));
    await renderHook(useSharedMediaLinks);
    expect(media()).toEqual({ kind: "link", url: "https://a.com/x.mp4" });
  });

  it("reads the name and size of a file", async () => {
    await renderHook(useSharedMediaLinks);
    await receive(fileLink("content://film"));
    expect(getInfo).toHaveBeenCalledWith("content://film");
    expect(media()).toEqual({
      kind: "file",
      file: { uri: "content://film", label: "film.mp4", sizeBytes: 42 },
    });
    expect(toasts()).toEqual([]);
  });

  it.each([
    ["no name", { name: null, size: 42 }],
    ["no size", { name: "film.mp4", size: null }],
  ])("does not take a file with %s", async (_what, info) => {
    getInfo.mockResolvedValue(info);
    await renderHook(useSharedMediaLinks);
    await receive(fileLink("content://film"));
    expect(media()).toBeNull();
    expect(toasts()).toEqual(["Can't share this file"]);
  });

  it("does not take a file that can't be read", async () => {
    getInfo.mockRejectedValue(new Error("Permission denied"));
    await renderHook(useSharedMediaLinks);
    await receive(fileLink("content://film"));
    expect(media()).toBeNull();
    expect(toasts()).toEqual(["Can't share this file"]);
  });

  it("explains unusable text and keeps what was waiting", async () => {
    await renderHook(useSharedMediaLinks);
    await receive(textLink("https://a.com/x.mp4"));
    await receive(textLink("https://youtu.be/1"));
    await receive(textLink("nothing here"));
    expect(toasts()).toEqual([
      "YouTube links aren't supported yet",
      "No link found in what you shared",
    ]);
    expect(media()).toEqual({ kind: "link", url: "https://a.com/x.mp4" });
  });

  it("leaves invite links alone", async () => {
    await renderHook(useSharedMediaLinks);
    await receive("ensembleplay://room/ABCD1234");
    expect(media()).toBeNull();
    expect(toasts()).toEqual([]);
  });

  it("keeps the newest when an older file is still being read", async () => {
    let finish: (info: unknown) => void = () => {};
    getInfo.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await renderHook(useSharedMediaLinks);
    await receive(fileLink("content://slow"));
    await receive(textLink("https://a.com/x.mp4"));
    await act(async () => finish({ name: "slow.mp4", size: 1 }));
    expect(media()).toEqual({ kind: "link", url: "https://a.com/x.mp4" });
  });

  it("forgets waiting media when the activity goes away", async () => {
    const { unmount } = await renderHook(useSharedMediaLinks);
    await receive(textLink("https://a.com/x.mp4"));
    await unmount();
    expect(media()).toBeNull();
    expect(remove).toHaveBeenCalled();
  });
});
