import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useSharedMediaStart } from "../../src/hooks/useSharedMediaStart.ts";
import { useSharedMediaStore, type SharedMedia } from "../../src/store/sharedMediaStore.ts";
import { useSocketStore } from "../../src/store/socketStore.ts";

let mockFocused = true;
const mockNavigation = { navigate: jest.fn(), isFocused: () => mockFocused };
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => mockNavigation,
  useIsFocused: () => mockFocused,
}));

const link = (name: string): SharedMedia => ({ kind: "link", url: `https://a.com/${name}.mp4` });
const share = (media: SharedMedia) =>
  act(async () => useSharedMediaStore.getState().setMedia(media));

const create = jest.fn();
const onArrive = jest.fn();
type Props = Parameters<typeof useSharedMediaStart>[0];
const ready: Props = {
  name: "Alex",
  connected: true,
  creating: false,
  manual: false,
  create,
  onArrive,
};
const render = (props: Partial<Props> = {}) =>
  renderHook((next: Props) => useSharedMediaStart(next), {
    initialProps: { ...ready, ...props },
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  useSocketStore.getState().setOffline(false);
  useSharedMediaStore.getState().clearMedia();
});

afterEach(async () => {
  await cleanup();
});

describe("useSharedMediaStart", () => {
  it("does nothing without media", async () => {
    await render();
    expect(create).not.toHaveBeenCalled();
    expect(onArrive).not.toHaveBeenCalled();
  });

  it("creates one room, also over later renders", async () => {
    const { rerender } = await render();
    await share(link("a"));
    expect(create).toHaveBeenCalledTimes(1);
    expect(onArrive).toHaveBeenCalledTimes(1);

    await rerender({ ...ready, creating: true });
    await rerender(ready);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("keeps the media after a failed try and leaves the next one to the person", async () => {
    const { result, rerender } = await render();
    await share(link("a"));
    await rerender({ ...ready, creating: true });
    await rerender({ ...ready, connected: false });
    expect(result.current.status).toBe("Tap Create a room once you're connected");
    await rerender(ready);

    expect(create).toHaveBeenCalledTimes(1);
    expect(result.current.media).toEqual(link("a"));
    expect(result.current.status).toBe("Tap Create a room to start");
  });

  it("waits for the connection", async () => {
    const { result, rerender } = await render({ connected: false });
    await share(link("a"));
    expect(create).not.toHaveBeenCalled();
    expect(result.current.status).toBe("Starts once the server is awake. That can take a minute.");

    await rerender(ready);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("does not blame the server when the phone is offline", async () => {
    useSocketStore.getState().setOffline(true);
    const { result, rerender } = await render({ connected: false });
    await share(link("a"));
    expect(result.current.status).toBe("Can't start a room while you're offline");
    expect(create).not.toHaveBeenCalled();

    await act(async () => useSocketStore.getState().setOffline(false));
    expect(result.current.status).toBe("Starts once the server is awake. That can take a minute.");
    await rerender(ready);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("asks for a missing name once, then carries on", async () => {
    const { rerender } = await render({ name: undefined });
    await share(link("a"));
    expect(mockNavigation.navigate).not.toHaveBeenCalled();

    await rerender({ ...ready, name: null });
    await rerender({ ...ready, name: null, connected: false });
    expect(mockNavigation.navigate.mock.calls).toEqual([["Profile"]]);
    expect(create).not.toHaveBeenCalled();

    await rerender(ready);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("does not ask again when Profile was left without a name", async () => {
    await act(async () => {
      useSharedMediaStore.getState().setMedia(link("a"));
      useSharedMediaStore.getState().setNameAsked();
    });
    const { result } = await render({ name: null });
    expect(mockNavigation.navigate).not.toHaveBeenCalled();
    expect(result.current.status).toBe("Add your name to start a room with it");
  });

  it("starts nothing while another screen is on top", async () => {
    mockFocused = false;
    await render();
    await share(link("a"));
    expect(create).not.toHaveBeenCalled();
  });

  it("leaves it to the person while they set a password", async () => {
    const { result, rerender } = await render({ manual: true });
    await share(link("a"));
    expect(create).not.toHaveBeenCalled();
    expect(result.current.status).toBe("Tap Create a room to start");

    await rerender(ready);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("uses the room that is already being created for media that arrives meanwhile", async () => {
    const { rerender } = await render({ creating: true });
    await share(link("a"));
    await rerender(ready);
    expect(create).not.toHaveBeenCalled();
  });

  it("starts nothing after a cancel", async () => {
    const { result, rerender } = await render({ connected: false });
    await share(link("a"));
    await act(async () => result.current.cancel());
    await rerender(ready);
    expect(create).not.toHaveBeenCalled();
    expect(result.current.media).toBeNull();
  });
});
