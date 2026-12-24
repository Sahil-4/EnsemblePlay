import { AppState, type AppStateStatus } from "react-native";
import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useKeyboardPadding } from "../../src/hooks/useKeyboardPadding.ts";

const mockHeight = { value: 0 };
jest.mock("react-native-reanimated", () => {
  const { useRef } = jest.requireActual("react");
  return {
    useAnimatedKeyboard: () => ({ height: mockHeight }),
    useSharedValue: (initial: unknown) => useRef({ value: initial }).current,
    // The worklet itself, so a test can run it at any moment.
    useAnimatedStyle: (worklet: () => unknown) => worklet,
  };
});

let onAppState: ((state: AppStateStatus) => void) | undefined;
const remove = jest.fn();

beforeEach(() => {
  mockHeight.value = 0;
  remove.mockClear();
  jest.spyOn(AppState, "addEventListener").mockImplementation(((
    _event: string,
    listener: (state: AppStateStatus) => void
  ) => {
    onAppState = listener;
    return { remove };
  }) as never);
});

afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

const render = async () => {
  const { result, unmount } = await renderHook(() => useKeyboardPadding(20, 8));
  const padding = () =>
    (result.current as unknown as () => { paddingBottom: number })().paddingBottom;
  return { padding, unmount };
};

describe("useKeyboardPadding", () => {
  it("follows the keyboard and never goes below the closed padding", async () => {
    const { padding } = await render();
    expect(padding()).toBe(20);
    mockHeight.value = 300;
    expect(padding()).toBe(308);
  });

  it("gives a new, visually equal value each time the app becomes active again", async () => {
    const { padding } = await render();
    let previous = padding();
    for (const state of ["background", "active", "background", "active"] as const) {
      await act(async () => onAppState?.(state));
      if (state === "active") expect(padding()).not.toBe(previous);
      else expect(padding()).toBe(previous);
      expect(padding()).toBeCloseTo(20, 1);
      previous = padding();
    }
  });

  it("stops listening on unmount", async () => {
    const { unmount } = await render();
    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
