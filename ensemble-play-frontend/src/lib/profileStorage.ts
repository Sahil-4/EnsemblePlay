import AsyncStorage from "@react-native-async-storage/async-storage";

// Explicit, namespaced AsyncStorage keys for the locally-persisted profile
// (display name + avatar color). Device-local only — not synced to
// roomStore, which holds a different, server-sourced `displayName` for the
// active room session. Phase 4's Home screen reads these back to feed the
// create/join flow.
const DISPLAY_NAME_KEY = "@ensembleplay/displayName";
const AVATAR_COLOR_IDX_KEY = "@ensembleplay/avatarColorIdx";

async function getPersistedDisplayName(): Promise<string | null> {
  return AsyncStorage.getItem(DISPLAY_NAME_KEY);
}

async function getPersistedAvatarColorIdx(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(AVATAR_COLOR_IDX_KEY);
  if (raw === null) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

async function setPersistedProfile(displayName: string, avatarColorIdx: number): Promise<void> {
  await AsyncStorage.setMany({
    [DISPLAY_NAME_KEY]: displayName,
    [AVATAR_COLOR_IDX_KEY]: String(avatarColorIdx),
  });
}

export {
  DISPLAY_NAME_KEY,
  AVATAR_COLOR_IDX_KEY,
  getPersistedDisplayName,
  getPersistedAvatarColorIdx,
  setPersistedProfile,
};
