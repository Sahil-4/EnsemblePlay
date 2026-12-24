import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useSharedMediaFill } from "../../src/hooks/useSharedMediaFill.ts";
import { useSharedMediaStore, type SharedMedia } from "../../src/store/sharedMediaStore.ts";

let mockFocused = true;
jest.mock("@react-navigation/native", () => ({ useIsFocused: () => mockFocused }));

const LINK: SharedMedia = { kind: "link", url: "https://a.com/x.mp4" };
const store = () => useSharedMediaStore.getState();
const onFill = jest.fn();
type Props = { enabled: boolean; busy: boolean };
const render = (initialProps: Props) =>
  renderHook((props: Props) => useSharedMediaFill({ ...props, onFill }), { initialProps });

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  store().clearMedia();
});

afterEach(async () => {
  await cleanup();
});

describe("useSharedMediaFill", () => {
  it("hands the media over once and takes it out of the store", async () => {
    store().setMedia(LINK);
    const { rerender } = await render({ enabled: true, busy: false });
    await rerender({ enabled: true, busy: false });
    expect(onFill.mock.calls).toEqual([[LINK]]);
    expect(store().media).toBeNull();
  });

  it("leaves it waiting while a video is being set", async () => {
    const { rerender } = await render({ enabled: true, busy: true });
    await act(async () => store().setMedia(LINK));
    expect(onFill).not.toHaveBeenCalled();
    await rerender({ enabled: true, busy: false });
    expect(onFill).toHaveBeenCalledTimes(1);
  });

  it("never fills in the room's own Change video sheet", async () => {
    store().setMedia(LINK);
    await render({ enabled: false, busy: false });
    expect(onFill).not.toHaveBeenCalled();
    expect(store().media).toBe(LINK);
  });
});
