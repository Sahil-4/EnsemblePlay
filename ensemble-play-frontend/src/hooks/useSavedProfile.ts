import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { getPersistedAvatarColorIdx, getPersistedDisplayName } from "../lib/profileStorage.ts";

type SavedProfile = {
  name: string | null;
  colorIdx: number;
};

/** The name and colour saved on this phone, read again on every focus; null until read. */
export function useSavedProfile(): SavedProfile | null {
  const [profile, setProfile] = useState<SavedProfile | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getPersistedDisplayName(), getPersistedAvatarColorIdx()]).then(
        ([name, colorIdx]) => {
          if (active) setProfile({ name: name?.trim() || null, colorIdx: colorIdx ?? 0 });
        }
      );
      return () => {
        active = false;
      };
    }, [])
  );

  return profile;
}
