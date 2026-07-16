import { useCallback, useState } from "react";
import { PERMISSIONS, RESULTS, requestMultiple } from "react-native-permissions";

export function useMediaPermissions(): {
  granted: boolean;
  request: () => Promise<void>;
} {
  const [granted, setGranted] = useState(false);

  const request = useCallback(async () => {
    const results = await requestMultiple([
      PERMISSIONS.ANDROID.CAMERA,
      PERMISSIONS.ANDROID.RECORD_AUDIO,
    ]);

    const allGranted = Object.values(results).every((status) => status === RESULTS.GRANTED);
    setGranted(allGranted);
  }, []);

  return { granted, request };
}
