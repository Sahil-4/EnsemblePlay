import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { clearRecentRooms, getRecentRooms, RecentRoomEntry } from "../lib/recentRoomsStorage.ts";

/** This phone's recent rooms, read again on every focus. */
export function useRecentRooms() {
  const [rooms, setRooms] = useState<RecentRoomEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getRecentRooms().then((recent) => {
        if (active) setRooms(recent);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const clear = useCallback(async () => {
    await clearRecentRooms();
    setRooms([]);
  }, []);

  return { rooms, clear };
}
