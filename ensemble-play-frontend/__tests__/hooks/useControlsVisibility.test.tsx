import { act, cleanup, renderHook } from "@testing-library/react-native";

import {
  CONTROLS_HIDE_DELAY_MS,
  useControlsVisibility,
} from "../../src/hooks/useControlsVisibility.ts";

const render = (pinned = false) =>
  renderHook((props: { pinned: boolean }) => useControlsVisibility(props.pinned), {
    initialProps: { pinned },
  });
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => jest.useFakeTimers());

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

describe("useControlsVisibility", () => {
  it("hides 3 seconds after it shows, not before", async () => {
    const { result } = await render();
    await wait(CONTROLS_HIDE_DELAY_MS - 1);
    expect(result.current.visible).toBe(true);
    await wait(1);
    expect(result.current.visible).toBe(false);
  });

  it("restarts the 3 seconds on every interaction", async () => {
    const { result } = await render();
    await wait(2000);
    await act(async () => result.current.keepVisible());
    await wait(2000);
    await act(async () => result.current.keepVisible());
    await wait(CONTROLS_HIDE_DELAY_MS - 1);
    expect(result.current.visible).toBe(true);
    await wait(1);
    expect(result.current.visible).toBe(false);
  });

  it("toggles on tap, and hides again after a tap showed it", async () => {
    const { result } = await render();
    await act(async () => result.current.toggle());
    expect(result.current.visible).toBe(false);
    await act(async () => result.current.toggle());
    expect(result.current.visible).toBe(true);
    await wait(CONTROLS_HIDE_DELAY_MS);
    expect(result.current.visible).toBe(false);
  });

  it("never hides while pinned, by time or by tap", async () => {
    const { result } = await render(true);
    await wait(60_000);
    await act(async () => result.current.toggle());
    expect(result.current.visible).toBe(true);
  });

  it("comes back when pinned while hidden, and gets a full 3 seconds afterwards", async () => {
    const { result, rerender } = await render();
    await wait(CONTROLS_HIDE_DELAY_MS);
    expect(result.current.visible).toBe(false);

    await rerender({ pinned: true });
    expect(result.current.visible).toBe(true);
    await wait(10_000);

    await rerender({ pinned: false });
    await wait(CONTROLS_HIDE_DELAY_MS - 1);
    expect(result.current.visible).toBe(true);
    await wait(1);
    expect(result.current.visible).toBe(false);
  });
});
