import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRoomExit } from "../../src/hooks/useRoomExit.ts";

const mockNavigation = { reset: jest.fn(), addListener: jest.fn(() => jest.fn()) };
jest.mock("@react-navigation/native", () => ({ useNavigation: () => mockNavigation }));
jest.mock("../../src/hooks/useSocket.ts", () => ({ useSocket: () => null }));

afterEach(async () => {
  await cleanup();
  jest.clearAllMocks();
});

describe("useRoomExit — exitToJoin", () => {
  it("puts Join in Room's place with the code and the reason, and Home beneath", async () => {
    const failure = { message: "This room needs a password", needsPassword: true };
    const { result } = await renderHook(() => useRoomExit("ABCD1234"));
    await act(async () => result.current.exitToJoin(failure));

    expect(mockNavigation.reset).toHaveBeenCalledWith({
      index: 1,
      routes: [{ name: "Home" }, { name: "JoinRoom", params: { code: "ABCD1234", failure } }],
    });
  });

  it("does not ask to leave on that way out", async () => {
    const { result } = await renderHook(() => useRoomExit("ABCD1234"));
    await act(async () => result.current.exitToJoin());

    const preventDefault = jest.fn();
    const calls = mockNavigation.addListener.mock.calls as unknown as [
      string,
      (e: { preventDefault: () => void }) => void,
    ][];
    await act(async () => calls.at(-1)?.[1]({ preventDefault }));
    expect(preventDefault).not.toHaveBeenCalled();
    expect(result.current.exitConfirmVisible).toBe(false);
  });
});
