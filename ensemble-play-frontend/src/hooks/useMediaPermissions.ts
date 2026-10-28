import { useCallback, useState } from "react";
import {
  PERMISSIONS,
  RESULTS,
  requestMultiple,
  requestNotifications,
} from "react-native-permissions";

export function useMediaPermissions(): {
  granted: boolean;
  requestMedia: () => Promise<void>;
  requestNotificationPermission: () => Promise<void>;
} {
  const [granted, setGranted] = useState(false);

  const requestMedia = useCallback(async () => {
    const results = await requestMultiple([
      PERMISSIONS.ANDROID.CAMERA,
      PERMISSIONS.ANDROID.RECORD_AUDIO,
    ]);

    const allGranted = Object.values(results).every((status) => status === RESULTS.GRANTED);
    setGranted(allGranted);
  }, []);

  // Independent of `requestMedia` — `Room.tsx` calls only this one on mount,
  // since camera/mic aren't used by any live feature yet (the mic toggle is
  // still inert) and shouldn't be prompted for just because a room was
  // entered. Split out from a single combined `request()` per review
  // feedback on the background-playback phase.
  const requestNotificationPermission = useCallback(async () => {
    // Explicit `[]` rather than relying on the real implementation's default
    // param — the package's own `react-native-permissions/mock` (wired into
    // jest.setup.js) calls `.filter()` on whatever's passed with no default,
    // so an omitted argument throws under test even though it's fine against
    // the real native module.
    await requestNotifications([]);
  }, []);

  return { granted, requestMedia, requestNotificationPermission };
}
