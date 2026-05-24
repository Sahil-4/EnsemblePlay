import { getRoomCode } from "../../src/utils/getRoomCode.js";

describe("getRoomCode", () => {
  it("returns a string", () => {
    expect(typeof getRoomCode()).toBe("string");
  });

  it("returns a string of default length 8", () => {
    expect(getRoomCode()).toHaveLength(8);
  });

  it("returns a string of the requested custom length", () => {
    expect(getRoomCode(10)).toHaveLength(10);
    expect(getRoomCode(3)).toHaveLength(3);
    expect(getRoomCode(1)).toHaveLength(1);
  });

  it("returns only uppercase letters and digits", () => {
    for (let i = 0; i < 50; i++) {
      expect(getRoomCode()).toMatch(/^[A-Z0-9]+$/);
    }
  });

  it("produces different values across multiple calls", () => {
    const codes = new Set(Array.from({ length: 20 }, () => getRoomCode()));
    expect(codes.size).toBeGreaterThan(1);
  });
});
