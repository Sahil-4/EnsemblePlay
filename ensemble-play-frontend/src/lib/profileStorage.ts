import AsyncStorage from "@react-native-async-storage/async-storage";

// Device-local only; separate from the `displayName` in roomStore.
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
