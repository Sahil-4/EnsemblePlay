import { act, renderHook } from "@testing-library/react-native";

import { useMediaPermissions } from "../../src/hooks/useMediaPermissions.ts";
import { PERMISSIONS, RESULTS, requestMultiple, requestNotifications } from "react-native-permissions";

jest.mock("react-native-permissions", () => ({
  __esModule: true,
  PERMISSIONS: {
    ANDROID: {
      CAMERA: "android.permission.CAMERA",
      RECORD_AUDIO: "android.permission.RECORD_AUDIO",
    },
  },
  RESULTS: {
    GRANTED: "granted",
    DENIED: "denied",
    BLOCKED: "blocked",
    LIMITED: "limited",
    UNAVAILABLE: "unavailable",
  },
  requestMultiple: jest.fn(),
  requestNotifications: jest.fn(),
}));

const mockRequestMultiple = requestMultiple as jest.Mock;
const mockRequestNotifications = requestNotifications as jest.Mock;

function allGranted() {
  return {
    [PERMISSIONS.ANDROID.CAMERA]: RESULTS.GRANTED,
    [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useMediaPermissions — initial state", () => {
  it("granted starts as false before requestMedia() is called", async () => {
    const { result } = await renderHook(() => useMediaPermissions());
    expect(result.current.granted).toBe(false);
  });
});

describe("useMediaPermissions — requestMedia() call contract", () => {
  it("calls requestMultiple with CAMERA and RECORD_AUDIO permissions", async () => {
    mockRequestMultiple.mockResolvedValue(allGranted());
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(mockRequestMultiple).toHaveBeenCalledTimes(1);
    expect(mockRequestMultiple).toHaveBeenCalledWith([
      PERMISSIONS.ANDROID.CAMERA,
      PERMISSIONS.ANDROID.RECORD_AUDIO,
    ]);
  });

  it("calls requestMultiple again on each requestMedia() call", async () => {
    mockRequestMultiple.mockResolvedValue(allGranted());
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });
    await act(async () => {
      await result.current.requestMedia();
    });

    expect(mockRequestMultiple).toHaveBeenCalledTimes(2);
  });

  it("does not touch requestNotifications — independent of requestNotificationPermission()", async () => {
    mockRequestMultiple.mockResolvedValue(allGranted());
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(mockRequestNotifications).not.toHaveBeenCalled();
  });

  it("requestMedia function reference is stable across re-renders", async () => {
    const { result, rerender } = await renderHook(() => useMediaPermissions());
    const firstRequestMedia = result.current.requestMedia;

    await rerender({});

    expect(result.current.requestMedia).toBe(firstRequestMedia);
  });
});

describe("useMediaPermissions — requestNotificationPermission() call contract", () => {
  it("calls requestNotifications once per requestNotificationPermission() call", async () => {
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestNotificationPermission();
    });

    expect(mockRequestNotifications).toHaveBeenCalledTimes(1);
  });

  it("calls requestNotifications again on each requestNotificationPermission() call", async () => {
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestNotificationPermission();
    });
    await act(async () => {
      await result.current.requestNotificationPermission();
    });

    expect(mockRequestNotifications).toHaveBeenCalledTimes(2);
  });

  it("does not touch requestMultiple — independent of requestMedia()", async () => {
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestNotificationPermission();
    });

    expect(mockRequestMultiple).not.toHaveBeenCalled();
  });

  it("requestNotificationPermission function reference is stable across re-renders", async () => {
    const { result, rerender } = await renderHook(() => useMediaPermissions());
    const firstRequestNotificationPermission = result.current.requestNotificationPermission;

    await rerender({});

    expect(result.current.requestNotificationPermission).toBe(firstRequestNotificationPermission);
  });
});

describe("useMediaPermissions — granted becomes true", () => {
  it("sets granted to true when both permissions are GRANTED", async () => {
    mockRequestMultiple.mockResolvedValue(allGranted());
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(true);
  });

  it("sets granted to true when requestMultiple returns an empty object (vacuous truth)", async () => {
    // Object.values({}).every(fn) === true — documents this edge case behavior
    mockRequestMultiple.mockResolvedValue({});
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(true);
  });
});

describe("useMediaPermissions — granted stays false", () => {
  it("stays false when camera is DENIED and audio is GRANTED", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.DENIED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });

  it("stays false when camera is GRANTED and audio is DENIED", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.GRANTED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.DENIED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });

  it("stays false when both permissions are DENIED", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.DENIED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.DENIED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });

  it("stays false when camera is BLOCKED (permanently denied)", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.BLOCKED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });

  it("stays false when camera is UNAVAILABLE (not supported on device)", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.UNAVAILABLE,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });

  it("stays false when camera is LIMITED (iOS partial grant)", async () => {
    mockRequestMultiple.mockResolvedValue({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.LIMITED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
    });
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(false);
  });
});

describe("useMediaPermissions — requestMultiple failure", () => {
  it("propagates the rejection and leaves granted as false when requestMultiple throws", async () => {
    // hook has no try/catch — the rejection surfaces to the caller;
    // setGranted is never reached so granted stays false
    mockRequestMultiple.mockRejectedValue(new Error("native module unavailable"));
    const { result } = await renderHook(() => useMediaPermissions());

    await act(async () => {
      try {
        await result.current.requestMedia();
      } catch {
        // expected
      }
    });

    expect(result.current.granted).toBe(false);
  });
});

describe("useMediaPermissions — state transitions", () => {
  it("updates granted from false to true after a successful requestMedia()", async () => {
    mockRequestMultiple.mockResolvedValue(allGranted());
    const { result } = await renderHook(() => useMediaPermissions());

    expect(result.current.granted).toBe(false);

    await act(async () => {
      await result.current.requestMedia();
    });

    expect(result.current.granted).toBe(true);
  });

  it("resets granted back to false if a subsequent requestMedia() is denied", async () => {
    const { result } = await renderHook(() => useMediaPermissions());

    mockRequestMultiple.mockResolvedValueOnce(allGranted());
    await act(async () => {
      await result.current.requestMedia();
    });
    expect(result.current.granted).toBe(true);

    mockRequestMultiple.mockResolvedValueOnce({
      [PERMISSIONS.ANDROID.CAMERA]: RESULTS.DENIED,
      [PERMISSIONS.ANDROID.RECORD_AUDIO]: RESULTS.GRANTED,
    });
    await act(async () => {
      await result.current.requestMedia();
    });
    expect(result.current.granted).toBe(false);
  });
});
