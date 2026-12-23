import AsyncStorage from "@react-native-async-storage/async-storage";

const RECENT_ROOMS_KEY = "@ensembleplay/recentRooms";
const MAX_RECENT_ROOMS = 8;

type RecentRoomEntry = {
  roomCode: string;
  timestamp: number;
};

async function getRecentRooms(): Promise<RecentRoomEntry[]> {
  const raw = await AsyncStorage.getItem(RECENT_ROOMS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Moves a repeated code to the top instead of listing it twice.
async function addRecentRoom(roomCode: string): Promise<RecentRoomEntry[]> {
  const existing = await getRecentRooms();
  const deduped = existing.filter((entry) => entry.roomCode !== roomCode);
  const updated = [{ roomCode, timestamp: Date.now() }, ...deduped].slice(0, MAX_RECENT_ROOMS);
  await AsyncStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
  return updated;
}

// Clears the device-local list only; the rooms themselves are not affected.
async function clearRecentRooms(): Promise<void> {
  await AsyncStorage.removeItem(RECENT_ROOMS_KEY);
}

export { RECENT_ROOMS_KEY, MAX_RECENT_ROOMS, getRecentRooms, addRecentRoom, clearRecentRooms };
export type { RecentRoomEntry };
