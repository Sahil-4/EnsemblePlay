import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useSocketConnected } from "../../src/hooks/useSocketConnected.ts";
import { useSocket } from "../../src/hooks/useSocket.ts";

jest.mock("../../src/hooks/useSocket.ts", () => ({
  useSocket: jest.fn(),
}));

const mockUseSocket = useSocket as jest.Mock;

const makeSocket = (connected: boolean) => {
  const listeners: Record<string, Set<() => void>> = {};
  return {
    connected,
    on: (event: string, listener: () => void) => {
      (listeners[event] ??= new Set()).add(listener);
    },
    off: (event: string, listener: () => void) => {
      listeners[event]?.delete(listener);
    },
    fire(event: string, nowConnected: boolean) {
      this.connected = nowConnected;
      listeners[event]?.forEach((listener) => listener());
    },
    listenerCount: () => Object.values(listeners).reduce((sum, set) => sum + set.size, 0),
  };
};

afterEach(async () => {
  await cleanup();
});

describe("useSocketConnected", () => {
  it("is false when there is no socket", async () => {
    mockUseSocket.mockReturnValue(null);
    const { result } = await renderHook(() => useSocketConnected());
    expect(result.current).toBe(false);
  });

  it("is true straight away when the socket is already connected", async () => {
    mockUseSocket.mockReturnValue(makeSocket(true));
    const { result } = await renderHook(() => useSocketConnected());
    expect(result.current).toBe(true);
  });

  it("follows connect, disconnect, a failed retry and reconnect", async () => {
    const socket = makeSocket(false);
    mockUseSocket.mockReturnValue(socket);
    const { result } = await renderHook(() => useSocketConnected());
    expect(result.current).toBe(false);

    await act(async () => socket.fire("connect", true));
    expect(result.current).toBe(true);

    await act(async () => socket.fire("disconnect", false));
    expect(result.current).toBe(false);

    await act(async () => socket.fire("connect_error", false));
    expect(result.current).toBe(false);

    await act(async () => socket.fire("connect", true));
    expect(result.current).toBe(true);
  });

  it("removes its listeners on unmount", async () => {
    const socket = makeSocket(true);
    mockUseSocket.mockReturnValue(socket);
    const { unmount } = await renderHook(() => useSocketConnected());
    expect(socket.listenerCount()).toBe(3);

    await unmount();
    expect(socket.listenerCount()).toBe(0);
  });
});
