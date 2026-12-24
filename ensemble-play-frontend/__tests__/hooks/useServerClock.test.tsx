import { AppState } from "react-native";
import { cleanup, renderHook } from "@testing-library/react-native";

import { useServerClock } from "../../src/hooks/useServerClock.ts";
import { measureServerClock } from "../../src/lib/serverClock.ts";
import type { SocketClientT } from "../../src/types/socket.types.ts";

jest.mock("../../src/lib/serverClock.ts", () => ({ measureServerClock: jest.fn() }));

const measure = measureServerClock as jest.Mock;

afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
  measure.mockClear();
});

it("measures on every connect and when the app is opened, until it is gone", async () => {
  const handlers: Record<string, () => void> = {};
  const socket = {
    on: jest.fn((event: string, handler: () => void) => (handlers[event] = handler)),
    off: jest.fn(),
  } as unknown as SocketClientT;
  let changeAppState: (state: "active" | "background") => void = () => {};
  const remove = jest.fn();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, handler) => {
    changeAppState = handler;
    return { remove } as never;
  });

  const { unmount } = await renderHook(() => useServerClock(socket));
  expect(measure).toHaveBeenCalledTimes(1);
  handlers.connect();
  expect(measure).toHaveBeenCalledTimes(2);
  changeAppState("background");
  expect(measure).toHaveBeenCalledTimes(2);
  changeAppState("active");
  expect(measure).toHaveBeenCalledTimes(3);
  expect(measure).toHaveBeenLastCalledWith(socket);

  await unmount();
  expect(socket.off).toHaveBeenCalledWith("connect", handlers.connect);
  expect(remove).toHaveBeenCalled();
});

it("does nothing without a socket", async () => {
  await renderHook(() => useServerClock(null));
  expect(measure).not.toHaveBeenCalled();
});
