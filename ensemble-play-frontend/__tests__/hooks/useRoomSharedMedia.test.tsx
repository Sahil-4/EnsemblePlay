import { act, cleanup, renderHook } from "@testing-library/react-native";
import Toast from "react-native-toast-message";

import { useRoomSharedMedia } from "../../src/hooks/useRoomSharedMedia.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";
import { useSharedMediaStore, type SharedMedia } from "../../src/store/sharedMediaStore.ts";

let mockConnected = true;
jest.mock("../../src/hooks/useSocketConnected.ts", () => ({
  useSocketConnected: () => mockConnected,
}));
const mockSubmit = jest.fn();
const mockClearError = jest.fn();
let mockError: string | null = null;
jest.mock("../../src/hooks/useSourceSubmit.ts", () => ({
  useSourceSubmit: () => ({
    submit: mockSubmit,
    error: mockError,
    clearError: mockClearError,
    submitting: false,
  }),
}));

const LINK: SharedMedia = { kind: "link", url: "https://a.com/x.mp4" };
const FILE: SharedMedia = {
  kind: "file",
  file: { uri: "content://film", label: "film.mp4", sizeBytes: 42 },
};
const store = () => useSharedMediaStore.getState();
const share = (media: SharedMedia) => act(async () => store().setMedia(media));

const actions = { closeOverlays: jest.fn(), exitToHome: jest.fn(), leaveNow: jest.fn() };
const render = (entered = true) =>
  renderHook(() => useRoomSharedMedia({ roomId: "ABCD1234", entered }, actions));

beforeEach(() => {
  jest.clearAllMocks();
  mockConnected = true;
  mockError = null;
  store().clearMedia();
  jest.spyOn(Toast, "show").mockImplementation(() => {});
  useRoomStore.setState({ roomId: "ABCD1234", isHost: true, endedReason: null });
});

afterEach(async () => {
  await cleanup();
});

describe("useRoomSharedMedia", () => {
  it("closes what is open, then asks; nothing happens before the answer", async () => {
    const { result } = await render();
    expect(result.current.question).toBeNull();
    await share(LINK);
    expect(actions.closeOverlays).toHaveBeenCalledTimes(1);
    expect(result.current.question).toBe(LINK);
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(actions.leaveNow).not.toHaveBeenCalled();
  });

  it.each([
    [LINK, LINK.kind === "link" && LINK.url],
    [FILE, FILE.kind === "file" && FILE.file],
  ])("changes the room's video", async (media, source) => {
    const { result } = await render();
    await share(media);
    await act(async () => result.current.changeVideo());
    expect(mockSubmit.mock.calls).toEqual([[source]]);
    expect(result.current.question).toBeNull();
    expect(store().media).toBeNull();
  });

  it("keeps asking while disconnected instead of sending into nowhere", async () => {
    mockConnected = false;
    const { result } = await render();
    await share(LINK);
    await act(async () => result.current.changeVideo());
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledTimes(1);
    expect(result.current.question).toBe(LINK);
  });

  it("shows the server's error once", async () => {
    mockError = "Not allowed";
    await render();
    expect(Toast.show).toHaveBeenCalledTimes(1);
    expect(mockClearError).toHaveBeenCalledTimes(1);
  });

  it("a new room leaves this one and keeps the media for Home", async () => {
    const { result } = await render();
    await share(FILE);
    await act(async () => result.current.startNewRoom());
    expect(actions.leaveNow).toHaveBeenCalledTimes(1);
    expect(store().media).toBe(FILE);
  });

  it("cancel drops the media and stays", async () => {
    const { result } = await render();
    await share(FILE);
    await act(async () => result.current.cancel());
    expect(result.current.question).toBeNull();
    expect(store().media).toBeNull();
    expect(actions.leaveNow).not.toHaveBeenCalled();
  });

  it("a newer one replaces the question", async () => {
    const { result } = await render();
    await share(FILE);
    await share(LINK);
    expect(result.current.question).toBe(LINK);
  });

  it("goes Home from the ended card", async () => {
    useRoomStore.setState({ roomId: null, endedReason: "destroyed" });
    await render();
    await share(LINK);
    expect(actions.exitToHome).toHaveBeenCalledTimes(1);
    expect(store().media).toBe(LINK);
  });

  it("shows the ended card first when the room ends during the question", async () => {
    const { result } = await render();
    await share(LINK);
    await act(async () => useRoomStore.setState({ roomId: null, endedReason: "destroyed" }));
    expect(result.current.question).toBeNull();
    expect(actions.exitToHome).not.toHaveBeenCalled();
    expect(store().media).toBe(LINK);
  });

  it("waits until an invite link has joined", async () => {
    useRoomStore.setState({ roomId: null, isHost: false });
    const { result } = await render(false);
    await share(LINK);
    expect(result.current.question).toBeNull();
    await act(async () => useRoomStore.setState({ roomId: "ABCD1234" }));
    expect(result.current.question).toBe(LINK);
  });

  it("an invite link opened after the media replaces it", async () => {
    await share(LINK);
    const { result } = await render(false);
    expect(store().media).toBeNull();
    expect(result.current.question).toBeNull();
  });
});
