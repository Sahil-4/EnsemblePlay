import { useCallback, useEffect, useState } from "react";
import { Keyboard } from "react-native";

import { useRoomStore } from "@store/roomStore.ts";

export type RoomSheet = "menu" | "people" | "changeVideo";

/** Which of the room's sheets is open. At most one; the end of the room closes it. */
export function useRoomSheets() {
  const [sheet, setSheet] = useState<RoomSheet | null>(null);
  const endedReason = useRoomStore((state) => state.endedReason);

  const open = useCallback((next: RoomSheet) => {
    // The sheet would open behind the keyboard of the chat below it.
    Keyboard.dismiss();
    setSheet(next);
  }, []);
  const openMenu = useCallback(() => open("menu"), [open]);
  const openPeople = useCallback(() => open("people"), [open]);
  const openChangeVideo = useCallback(() => open("changeVideo"), [open]);
  const closeSheet = useCallback(() => setSheet(null), []);

  useEffect(() => {
    if (endedReason) closeSheet();
  }, [endedReason, closeSheet]);

  return { sheet, openMenu, openPeople, openChangeVideo, closeSheet };
}
