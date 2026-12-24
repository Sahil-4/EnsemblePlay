import { act, cleanup, renderHook } from "@testing-library/react-native";
import { BackHandler, type HardwareBackPressEvent } from "react-native";

import { useFullScreen } from "../../src/hooks/useFullScreen.ts";
import { useHardwareBack } from "../../src/hooks/useHardwareBack.ts";
import { useRoomExit } from "../../src/hooks/useRoomExit.ts";
import { useRoomSheets } from "../../src/hooks/useRoomSheets.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

const mockNavigation = {
  setOptions: jest.fn(),
  reset: jest.fn(),
  addListener: jest.fn((_event: string, _listener: (event: unknown) => void) => jest.fn()),
};
jest.mock("@react-navigation/native", () => ({ useNavigation: () => mockNavigation }));

const mockSocket = { connected: true, emit: jest.fn() };
jest.mock("../../src/hooks/useSocket.ts", () => ({ useSocket: () => mockSocket }));

// Same as Android's: the newest listener goes first, and true stops the event.
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListeners: BackListener[] = [];
let registrations = 0;
const pressBack = () =>
  act(async () => {
    [...backListeners].reverse().some((listener) => listener({} as HardwareBackPressEvent));
  });

/** Room's layers, with `Sheet` and `ConfirmSheet` reduced to their back handlers. */
const useRoomLayers = () => {
  const roomExit = useRoomExit("ABC123");
  const fullScreen = useFullScreen();
  const sheets = useRoomSheets();
  useHardwareBack(sheets.closeSheet, sheets.sheet !== null);
  useHardwareBack(roomExit.cancelExit, roomExit.exitConfirmVisible);
  return { ...roomExit, ...fullScreen, ...sheets };
};

beforeEach(() => {
  jest.clearAllMocks();
  backListeners = [];
  registrations = 0;
  mockSocket.connected = true;
  useRoomStore.getState().clearEndedReason();
  useRoomStore.setState({ isHost: false });
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
    registrations += 1;
    backListeners.push(listener);
    return {
      remove: () => {
        backListeners = backListeners.filter((other) => other !== listener);
      },
    };
  });
});

afterEach(async () => {
  await cleanup();
});

describe("hardware back in Room", () => {
  it("closes dialog, sheet, full screen, then asks to leave", async () => {
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.enter());
    await act(async () => result.current.openMenu());
    await act(async () => result.current.askToLeave());

    await pressBack();
    expect(result.current.exitConfirmVisible).toBe(false);
    expect(result.current.sheet).toBe("menu");

    await pressBack();
    expect(result.current.sheet).toBeNull();
    expect(result.current.isFullScreen).toBe(true);

    await pressBack();
    expect(result.current.isFullScreen).toBe(false);
    expect(result.current.exitConfirmVisible).toBe(false);

    await pressBack();
    expect(result.current.exitConfirmVisible).toBe(true);
    await pressBack();
    expect(result.current.exitConfirmVisible).toBe(false);
    expect(mockNavigation.reset).not.toHaveBeenCalled();
  });

  it("registers Room's own handler once, so a re-render cannot jump the queue", async () => {
    const { result, rerender } = await renderHook(useRoomLayers);
    await act(async () => result.current.enter());
    expect(registrations).toBe(2);
    await rerender(undefined);
    await act(async () => useRoomStore.setState({ isHost: true }));
    expect(registrations).toBe(2);

    await pressBack();
    expect(result.current.isFullScreen).toBe(false);
    expect(result.current.exitConfirmVisible).toBe(false);
  });

  it("goes Home once the room has ended, with the dialog and sheet closed", async () => {
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.openPeople());
    await act(async () => result.current.askToLeave());
    await act(async () => useRoomStore.getState().setEndedReason("destroyed"));
    expect(result.current.sheet).toBeNull();
    expect(result.current.exitConfirmVisible).toBe(false);

    await pressBack();
    expect(mockNavigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: "Home" }] });
    expect(useRoomStore.getState().endedReason).toBeNull();
  });
});

describe("useRoomExit", () => {
  const removeScreen = async () => {
    const event = { preventDefault: jest.fn() };
    const listener = mockNavigation.addListener.mock.lastCall?.[1];
    await act(async () => listener?.(event));
    return event;
  };

  it("turns any other way out into the leave dialog", async () => {
    const { result } = await renderHook(useRoomLayers);
    const event = await removeScreen();
    expect(event.preventDefault).toHaveBeenCalled();
    expect(result.current.exitConfirmVisible).toBe(true);
  });

  it("lets its own navigation through", async () => {
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.exitToHome());
    const event = await removeScreen();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("a viewer leaves at once", async () => {
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.confirmExit());
    expect(mockSocket.emit).toHaveBeenCalledWith("leave-room", { roomId: "ABC123" });
    expect(mockNavigation.reset).toHaveBeenCalledTimes(1);
  });

  it("a host ends the room and waits for the broadcast", async () => {
    useRoomStore.setState({ isHost: true });
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.confirmExit());
    expect(mockSocket.emit).toHaveBeenCalledWith("destroy-room", { roomId: "ABC123" });
    expect(mockNavigation.reset).not.toHaveBeenCalled();
  });

  it.each([
    [true, "destroy-room"],
    [false, "leave-room"],
  ])("leaves at once for a new room (host: %s)", async (isHost, event) => {
    useRoomStore.setState({ isHost });
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.leaveNow());
    expect(mockSocket.emit.mock.calls).toEqual([[event, { roomId: "ABC123" }]]);
    expect(mockNavigation.reset).toHaveBeenCalledTimes(1);
    expect(result.current.exitConfirmVisible).toBe(false);
  });

  it("sends nothing while disconnected and just leaves", async () => {
    mockSocket.connected = false;
    const { result } = await renderHook(useRoomLayers);
    await act(async () => result.current.confirmExit());
    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(mockNavigation.reset).toHaveBeenCalledTimes(1);
  });
});
