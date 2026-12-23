import { act, cleanup, renderHook } from "@testing-library/react-native";
import Toast from "react-native-toast-message";

import { useRoomEndedExit } from "../../src/hooks/useRoomEndedExit.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

const mockReset = jest.fn();
const mockNavigation = { reset: mockReset };
let mockFocused = true;

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => mockNavigation,
  useIsFocused: () => mockFocused,
}));
jest.mock("react-native-toast-message", () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));

const mockShow = Toast.show as jest.Mock;

const endRoom = (reason: "destroyed" | "kicked" | "connection-lost") =>
  act(async () => useRoomStore.getState().setEndedReason(reason));

beforeEach(() => {
  mockFocused = true;
  useRoomStore.getState().clearEndedReason();
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
});

describe("useRoomEndedExit", () => {
  it("does nothing while the room is alive", async () => {
    await renderHook(() => useRoomEndedExit());
    expect(mockShow).not.toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
  });

  it.each([
    ["connection-lost", "Connection lost"],
    ["destroyed", "Room ended"],
    ["kicked", "You were removed"],
  ] as const)("on %s it toasts, goes Home once and clears the reason", async (reason, text) => {
    await renderHook(() => useRoomEndedExit());
    await endRoom(reason);

    expect(mockShow).toHaveBeenCalledTimes(1);
    expect(mockShow).toHaveBeenCalledWith(expect.objectContaining({ text1: text }));
    expect(mockReset).toHaveBeenCalledTimes(1);
    expect(mockReset).toHaveBeenCalledWith({ index: 0, routes: [{ name: "Home" }] });
    expect(useRoomStore.getState().endedReason).toBeNull();
  });

  it("leaves the reason for the focused screen when it is covered by another one", async () => {
    mockFocused = false;
    await renderHook(() => useRoomEndedExit());
    await endRoom("connection-lost");

    expect(mockShow).not.toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
    expect(useRoomStore.getState().endedReason).toBe("connection-lost");
  });
});
