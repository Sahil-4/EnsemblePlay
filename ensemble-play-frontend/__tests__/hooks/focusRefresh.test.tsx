import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRecentRooms } from "../../src/hooks/useRecentRooms.ts";
import { useSavedProfile } from "../../src/hooks/useSavedProfile.ts";
import { setPersistedProfile } from "../../src/lib/profileStorage.ts";
import { addRecentRoom, getRecentRooms } from "../../src/lib/recentRoomsStorage.ts";

type FocusEffect = () => void;
const mockFocusEffects = new Set<FocusEffect>();
jest.mock("@react-navigation/native", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    useFocusEffect: (effect: FocusEffect) =>
      useEffect(() => {
        mockFocusEffects.add(effect);
        effect();
        return () => mockFocusEffects.delete(effect);
      }, [effect]),
  };
});

const mockStorage = new Map<string, string>();
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: async (key: string) => mockStorage.get(key) ?? null,
    setItem: async (key: string, value: string) => mockStorage.set(key, value),
    removeItem: async (key: string) => mockStorage.delete(key),
    setMany: async (entries: Record<string, string>) =>
      Object.entries(entries).forEach(([key, value]) => mockStorage.set(key, value)),
  },
}));

const focus = () => act(async () => mockFocusEffects.forEach((effect) => effect()));

beforeEach(() => {
  mockStorage.clear();
});

afterEach(async () => {
  await cleanup();
});

describe("useSavedProfile", () => {
  it("has no name before one is saved, and reads a new one on focus", async () => {
    const { result } = await renderHook(() => useSavedProfile());
    expect(result.current).toEqual({ name: null, colorIdx: 0 });

    await setPersistedProfile("Alex", 3);
    await focus();
    expect(result.current).toEqual({ name: "Alex", colorIdx: 3 });
  });
});

describe("useRecentRooms", () => {
  it("reads the list again on focus and clears it", async () => {
    const { result } = await renderHook(() => useRecentRooms());
    expect(result.current.rooms).toEqual([]);

    await addRecentRoom("ABCD1234");
    await focus();
    expect(result.current.rooms.map((room) => room.roomCode)).toEqual(["ABCD1234"]);

    await act(async () => result.current.clear());
    expect(result.current.rooms).toEqual([]);
    expect(await getRecentRooms()).toEqual([]);
  });
});
