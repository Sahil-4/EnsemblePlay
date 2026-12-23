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

  // Separate from `requestMedia` so entering a room never prompts for camera/mic.
  const requestNotificationPermission = useCallback(async () => {
    // Explicit `[]`: the package's Jest mock has no default and throws without it.
    await requestNotifications([]);
  }, []);

  return { granted, requestMedia, requestNotificationPermission };
}
