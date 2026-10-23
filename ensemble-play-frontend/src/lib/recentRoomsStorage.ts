import AsyncStorage from "@react-native-async-storage/async-storage";

// Device-local "recent rooms" list for Home — room code + timestamp only.
// Deliberately title-less (ui-redesign-plan-27-08.md §2.2): there's no
// room-title or participant-list data anywhere in this app's real model, so
// nothing beyond what actually happened (which code, when) is stored.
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

// Prepends a new entry, de-duping any earlier entry for the same room code
// (re-creating/re-joining a room bumps it to the top rather than listing it
// twice), then caps the list at MAX_RECENT_ROOMS.
async function addRecentRoom(roomCode: string): Promise<RecentRoomEntry[]> {
  const existing = await getRecentRooms();
  const deduped = existing.filter((entry) => entry.roomCode !== roomCode);
  const updated = [{ roomCode, timestamp: Date.now() }, ...deduped].slice(0, MAX_RECENT_ROOMS);
  await AsyncStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(updated));
  return updated;
}

export { RECENT_ROOMS_KEY, MAX_RECENT_ROOMS, getRecentRooms, addRecentRoom };
export type { RecentRoomEntry };
