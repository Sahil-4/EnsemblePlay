import {
  formatExpiryRemaining,
  formatMessageTime,
  formatRelativeTime,
  formatTime,
} from "../../src/lib/formatRoom.ts";

describe("formatTime", () => {
  it.each([
    [0, "0:00"],
    [9.9, "0:09"],
    [65, "1:05"],
    [600, "10:00"],
    [3725, "62:05"],
    [-3, "0:00"],
  ])("formats %s seconds as %s", (seconds, expected) => {
    expect(formatTime(seconds)).toBe(expected);
  });
});

describe("formatExpiryRemaining", () => {
  const NOW = 1_700_000_000_000;
  const MINUTE = 60_000;

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows a placeholder when the room has no expiry", () => {
    expect(formatExpiryRemaining(null)).toBe("--");
  });

  it.each([
    [180 * MINUTE, "3h 0m"],
    [125 * MINUTE, "2h 5m"],
    [59 * MINUTE + 59_999, "59m"],
    [30_000, "0m"],
    [-MINUTE, "0m"],
  ])("formats %s ms remaining as %s", (remaining, expected) => {
    expect(formatExpiryRemaining(NOW + remaining)).toBe(expected);
  });
});

describe("formatRelativeTime", () => {
  const NOW = 1_700_000_000_000;
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [-MINUTE, "Just now"],
    [59_999, "Just now"],
    [MINUTE, "1m ago"],
    [59 * MINUTE, "59m ago"],
    [HOUR, "1h ago"],
    [23 * HOUR, "23h ago"],
    [24 * HOUR, "Yesterday"],
    [48 * HOUR, "2d ago"],
  ])("formats %s ms ago as %s", (elapsed, expected) => {
    expect(formatRelativeTime(NOW - elapsed)).toBe(expected);
  });
});

describe("formatMessageTime", () => {
  it("shows local hours and minutes, zero-padded", () => {
    expect(formatMessageTime(new Date(2026, 0, 5, 7, 4, 59).getTime())).toBe("07:04");
    expect(formatMessageTime(new Date(2026, 0, 5, 23, 45).getTime())).toBe("23:45");
  });
});
