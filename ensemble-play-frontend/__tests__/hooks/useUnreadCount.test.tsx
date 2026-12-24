import { cleanup, renderHook } from "@testing-library/react-native";

import { useUnreadCount } from "../../src/hooks/useUnreadCount.ts";

type Props = { counting: boolean; messages: number };
const render = (initialProps: Props) =>
  renderHook(({ counting, messages }: Props) => useUnreadCount(counting, messages), {
    initialProps,
  });

afterEach(async () => {
  await cleanup();
});

describe("useUnreadCount", () => {
  it("stays 0 while it is not counting", async () => {
    const { result, rerender } = await render({ counting: false, messages: 2 });
    await rerender({ counting: false, messages: 9 });
    expect(result.current).toBe(0);
  });

  it("counts only messages that arrive after it starts", async () => {
    const { result, rerender } = await render({ counting: false, messages: 4 });
    await rerender({ counting: true, messages: 4 });
    expect(result.current).toBe(0);
    await rerender({ counting: true, messages: 5 });
    await rerender({ counting: true, messages: 7 });
    expect(result.current).toBe(3);
  });

  it("starts from 0 again the next time", async () => {
    const { result, rerender } = await render({ counting: true, messages: 0 });
    await rerender({ counting: true, messages: 3 });
    await rerender({ counting: false, messages: 3 });
    expect(result.current).toBe(0);
    await rerender({ counting: true, messages: 3 });
    expect(result.current).toBe(0);
    await rerender({ counting: true, messages: 4 });
    expect(result.current).toBe(1);
  });

  it("never goes below 0 when the list is cleared", async () => {
    const { result, rerender } = await render({ counting: true, messages: 5 });
    await rerender({ counting: true, messages: 0 });
    expect(result.current).toBe(0);
  });
});
