import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  RECENT_ROOMS_KEY,
  addRecentRoom,
  clearRecentRooms,
  getRecentRooms,
} from "../../src/lib/recentRoomsStorage.ts";

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("clearRecentRooms", () => {
  it("empties a populated list", async () => {
    await addRecentRoom("ABCD1234");
    await addRecentRoom("WXYZ5678");
    expect(await getRecentRooms()).toHaveLength(2);

    await clearRecentRooms();

    expect(await getRecentRooms()).toEqual([]);
  });

  it("removes the storage key itself", async () => {
    await addRecentRoom("ABCD1234");
    await clearRecentRooms();
    expect(await AsyncStorage.getItem(RECENT_ROOMS_KEY)).toBeNull();
  });

  it("resolves when there is nothing to clear", async () => {
    await expect(clearRecentRooms()).resolves.toBeUndefined();
    expect(await getRecentRooms()).toEqual([]);
  });

  it("lets new rooms be added again after a clear", async () => {
    await addRecentRoom("ABCD1234");
    await clearRecentRooms();
    await addRecentRoom("WXYZ5678");
    const rooms = await getRecentRooms();
    expect(rooms).toHaveLength(1);
    expect(rooms[0].roomCode).toBe("WXYZ5678");
  });
});
