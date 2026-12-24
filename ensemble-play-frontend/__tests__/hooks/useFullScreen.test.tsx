import { act, cleanup, renderHook } from "@testing-library/react-native";
import { BackHandler, type HardwareBackPressEvent } from "react-native";

import { useFullScreen } from "../../src/hooks/useFullScreen.ts";

const mockSetOptions = jest.fn();
const mockNavigation = { setOptions: mockSetOptions };
jest.mock("@react-navigation/native", () => ({ useNavigation: () => mockNavigation }));

const FULL_SCREEN = { orientation: "landscape", statusBarHidden: true, navigationBarHidden: true };
const NORMAL = { orientation: "portrait_up", statusBarHidden: false, navigationBarHidden: false };

const mockRemove = jest.fn();
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let pressBack: BackListener | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  pressBack = null;
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
    pressBack = handler;
    return { remove: mockRemove };
  });
});

afterEach(async () => {
  await cleanup();
});

describe("useFullScreen", () => {
  it("changes nothing until it is entered", async () => {
    const { result } = await renderHook(() => useFullScreen());
    expect(result.current.isFullScreen).toBe(false);
    expect(mockSetOptions).not.toHaveBeenCalled();
    expect(pressBack).toBeNull();
  });

  it("goes landscape without bars on enter, and back on exit", async () => {
    const { result } = await renderHook(() => useFullScreen());

    await act(async () => result.current.enter());
    expect(result.current.isFullScreen).toBe(true);
    expect(mockSetOptions).toHaveBeenLastCalledWith(FULL_SCREEN);

    await act(async () => result.current.exit());
    expect(result.current.isFullScreen).toBe(false);
    expect(mockSetOptions).toHaveBeenLastCalledWith(NORMAL);
    expect(mockSetOptions).toHaveBeenCalledTimes(2);
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it("leaves full screen on hardware back and stops the event there", async () => {
    const { result } = await renderHook(() => useFullScreen());
    await act(async () => result.current.enter());

    let handled: boolean | null | undefined;
    await act(async () => {
      handled = pressBack?.({} as HardwareBackPressEvent);
    });
    expect(handled).toBe(true);
    expect(result.current.isFullScreen).toBe(false);
    expect(mockSetOptions).toHaveBeenLastCalledWith(NORMAL);
  });

  it("restores portrait and the bars when unmounted in full screen", async () => {
    const { result, unmount } = await renderHook(() => useFullScreen());
    await act(async () => result.current.enter());
    await unmount();
    expect(mockSetOptions).toHaveBeenLastCalledWith(NORMAL);
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it("does not touch the options when unmounted outside full screen", async () => {
    const { unmount } = await renderHook(() => useFullScreen());
    await unmount();
    expect(mockSetOptions).not.toHaveBeenCalled();
  });
});
