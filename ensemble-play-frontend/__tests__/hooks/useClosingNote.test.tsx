import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useClosingNote } from "../../src/hooks/useClosingNote.ts";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;

beforeEach(() => jest.useFakeTimers({ now: NOW }));

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

describe("useClosingNote", () => {
  it.each([null, NOW - 1, NOW])("is undefined for an expiry of %s", async (expiresAt) => {
    const { result } = await renderHook(() => useClosingNote(expiresAt));
    expect(result.current).toBeUndefined();
  });

  it("counts down and disappears once the time has passed", async () => {
    const { result } = await renderHook(() => useClosingNote(NOW + 179 * MINUTE));
    expect(result.current).toBe("Closes in 2h 59m");
    await act(async () => jest.advanceTimersByTime(MINUTE));
    expect(result.current).toBe("Closes in 2h 58m");
    await act(async () => jest.advanceTimersByTime(178 * MINUTE));
    expect(result.current).toBeUndefined();
  });
});
