import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useSharedMediaExit } from "../../src/hooks/useSharedMediaExit.ts";
import { useSharedMediaStore, type SharedMedia } from "../../src/store/sharedMediaStore.ts";

const mockNavigation = { popToTop: jest.fn() };
let mockFocused = true;
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => mockNavigation,
  useIsFocused: () => mockFocused,
}));
let mockSavedName: string | null = "Alex";
jest.mock("../../src/lib/profileStorage.ts", () => ({
  getPersistedDisplayName: async () => mockSavedName,
}));

const link = (name: string): SharedMedia => ({ kind: "link", url: `https://a.com/${name}.mp4` });
const store = () => useSharedMediaStore.getState();
const share = (media: SharedMedia) => act(async () => store().setMedia(media));

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  mockSavedName = "Alex";
  store().clearMedia();
});

afterEach(async () => {
  await cleanup();
});

describe("useSharedMediaExit", () => {
  it.each(["JoinRoom", "Profile"] as const)("goes Home from %s", async (screen) => {
    await renderHook(() => useSharedMediaExit(screen));
    await share(link("a"));
    expect(mockNavigation.popToTop).toHaveBeenCalledTimes(1);
    expect(store().media).toEqual(link("a"));
  });

  it("stays on Profile until a name is saved, and leaving it counts as asked", async () => {
    mockSavedName = null;
    const { unmount } = await renderHook(() => useSharedMediaExit("Profile"));
    await share(link("a"));
    expect(mockNavigation.popToTop).not.toHaveBeenCalled();
    expect(store().nameAsked).toBe(false);
    await unmount();
    expect(store().nameAsked).toBe(true);
  });

  it("lets a join finish first", async () => {
    const { rerender } = await renderHook(
      ({ joining }: { joining: boolean }) => useSharedMediaExit("JoinRoom", joining),
      { initialProps: { joining: true } }
    );
    await share(link("a"));
    expect(mockNavigation.popToTop).not.toHaveBeenCalled();
    await rerender({ joining: false });
    expect(mockNavigation.popToTop).toHaveBeenCalledTimes(1);
  });

  it("stays when the media was waiting before the screen opened", async () => {
    await share(link("a"));
    await renderHook(() => useSharedMediaExit("JoinRoom"));
    expect(mockNavigation.popToTop).not.toHaveBeenCalled();
  });

  it("drops only the older media once the person joined a room", async () => {
    await share(link("a"));
    const { result } = await renderHook(() => useSharedMediaExit("JoinRoom", true));
    await share(link("b"));
    result.current();
    expect(store().media).toEqual(link("b"));

    await act(async () => store().setMedia(link("c")));
    const second = await renderHook(() => useSharedMediaExit("JoinRoom", true));
    await act(async () => second.result.current());
    expect(store().media).toBeNull();
  });

  it("does nothing under another screen", async () => {
    mockFocused = false;
    await renderHook(() => useSharedMediaExit("JoinRoom"));
    await share(link("a"));
    expect(mockNavigation.popToTop).not.toHaveBeenCalled();
  });
});
