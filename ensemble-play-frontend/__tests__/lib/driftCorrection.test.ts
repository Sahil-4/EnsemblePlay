import {
  correctDrift,
  nextSeekGap,
  SEEK_ABOVE,
  SEEK_AGAIN_ABOVE,
  seekCostSeen,
} from "../../src/lib/driftCorrection.ts";

describe("correctDrift", () => {
  it("leaves a tiny difference alone", () => {
    expect(correctDrift(0.02, 1, SEEK_ABOVE)).toBe(1);
    expect(correctDrift(-0.02, 1, SEEK_ABOVE)).toBe(1);
  });

  it("speeds up when behind and slows down when ahead, never by more than 5 percent", () => {
    expect(correctDrift(0.06, 1, SEEK_ABOVE)).toBeCloseTo(1.03);
    expect(correctDrift(-0.06, 1, SEEK_ABOVE)).toBeCloseTo(0.97);
    for (let drift = -30; drift <= 30; drift += 0.013) {
      const answer = correctDrift(drift, 1, Infinity);
      expect(answer).not.toBe("seek");
      expect(Math.abs((answer as number) - 1)).toBeLessThanOrEqual(0.05 + 1e-9);
    }
  });

  it("finishes a running correction instead of stopping where it would not have started", () => {
    expect(correctDrift(0.02, 1.03, SEEK_ABOVE)).toBeCloseTo(1.01);
    expect(correctDrift(0.009, 1.01, SEEK_ABOVE)).toBe(1);
  });

  it("does not change the speed for a single percent, but turns around at once", () => {
    expect(correctDrift(0.06, 1.04, SEEK_ABOVE)).toBe(1.04);
    expect(correctDrift(0.06, 1.05, SEEK_ABOVE)).toBeCloseTo(1.03);
    expect(correctDrift(-0.02, 1.01, SEEK_ABOVE)).toBeCloseTo(0.99);
  });

  it("seeks for a large difference, but only when allowed", () => {
    expect(correctDrift(SEEK_ABOVE + 0.01, 1, SEEK_ABOVE)).toBe("seek");
    expect(correctDrift(-SEEK_ABOVE - 0.01, 1, SEEK_ABOVE)).toBe("seek");
    expect(correctDrift(SEEK_ABOVE - 0.01, 1, SEEK_ABOVE)).toBeCloseTo(1.05);
    expect(correctDrift(12, 1, Infinity)).toBeCloseTo(1.05);
    expect(correctDrift(SEEK_AGAIN_ABOVE + 0.01, 1, SEEK_AGAIN_ABOVE)).toBe("seek");
  });
});

describe("nextSeekGap", () => {
  it("waits longer each time seeks keep being needed, up to a minute", () => {
    const gaps = [];
    let gap = 0;
    for (let i = 0; i < 6; i++) gaps.push((gap = nextSeekGap(gap, gap + 1)));
    expect(gaps).toEqual([3000, 6000, 12_000, 24_000, 48_000, 60_000]);
  });

  it("starts over after a quiet time", () => {
    expect(nextSeekGap(40_000, 101_000)).toBe(3000);
    expect(nextSeekGap(0, Infinity)).toBe(3000);
  });
});

describe("seekCostSeen", () => {
  it("is the time aimed ahead plus what was missing", () => {
    expect(seekCostSeen(0.4, 0.3)).toBeCloseTo(0.7);
    expect(seekCostSeen(0.4, -0.3)).toBeCloseTo(0.1);
  });

  it("stays within reason after a stall or a jump", () => {
    expect(seekCostSeen(0.4, 20)).toBe(1.5);
    expect(seekCostSeen(0.4, -20)).toBe(0);
  });
});
