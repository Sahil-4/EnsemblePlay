import { validateSetVideoSourceDTO, MAX_LOCAL_LABEL_LEN } from "../../src/dto/socket-payload.dto.js";

describe("validateSetVideoSourceDTO", () => {
  it("accepts a remote source and tags it as remote", () => {
    const r = validateSetVideoSourceDTO({ roomId: "r1", remoteURL: "https://x.com/v.mp4" });
    expect(r).toEqual({
      success: true,
      data: { roomId: "r1", sourceType: "remote", remoteURL: "https://x.com/v.mp4" },
    });
  });

  it("accepts an explicit remote sourceType", () => {
    const r = validateSetVideoSourceDTO({
      roomId: "r1",
      sourceType: "remote",
      remoteURL: "https://x.com/v.mp4",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a remote source without remoteURL", () => {
    expect(validateSetVideoSourceDTO({ roomId: "r1" }).success).toBe(false);
    expect(validateSetVideoSourceDTO({ roomId: "r1", sourceType: "remote" }).success).toBe(false);
  });

  it("accepts a local source", () => {
    const r = validateSetVideoSourceDTO({
      roomId: "r1",
      sourceType: "local",
      label: "movie.mp4",
      sizeBytes: 1024,
    });
    expect(r).toEqual({
      success: true,
      data: { roomId: "r1", sourceType: "local", label: "movie.mp4", sizeBytes: 1024 },
    });
  });

  it("drops any remoteURL sent with a local source", () => {
    const r = validateSetVideoSourceDTO({
      roomId: "r1",
      sourceType: "local",
      label: "a.mp4",
      sizeBytes: 1,
      remoteURL: "content://media/picker/secret",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).not.toHaveProperty("remoteURL");
  });

  it.each([
    ["missing label", { sizeBytes: 1 }],
    ["empty label", { label: "", sizeBytes: 1 }],
    ["label too long", { label: "a".repeat(MAX_LOCAL_LABEL_LEN + 1), sizeBytes: 1 }],
    ["missing sizeBytes", { label: "a" }],
    ["zero sizeBytes", { label: "a", sizeBytes: 0 }],
    ["negative sizeBytes", { label: "a", sizeBytes: -5 }],
    ["fractional sizeBytes", { label: "a", sizeBytes: 1.5 }],
    ["string sizeBytes", { label: "a", sizeBytes: "10" }],
    ["NaN sizeBytes", { label: "a", sizeBytes: NaN }],
  ])("rejects a local source with %s", (_name, extra) => {
    const r = validateSetVideoSourceDTO({ roomId: "r1", sourceType: "local", ...extra });
    expect(r.success).toBe(false);
  });

  it("accepts a label of exactly the max length", () => {
    const r = validateSetVideoSourceDTO({
      roomId: "r1",
      sourceType: "local",
      label: "a".repeat(MAX_LOCAL_LABEL_LEN),
      sizeBytes: 1,
    });
    expect(r.success).toBe(true);
  });

  it("rejects an unknown sourceType", () => {
    expect(
      validateSetVideoSourceDTO({ roomId: "r1", sourceType: "torrent", remoteURL: "x" }).success,
    ).toBe(false);
  });

  it("rejects a missing roomId and non-object payloads", () => {
    expect(validateSetVideoSourceDTO({ remoteURL: "x" }).success).toBe(false);
    expect(validateSetVideoSourceDTO(null).success).toBe(false);
  });
});
