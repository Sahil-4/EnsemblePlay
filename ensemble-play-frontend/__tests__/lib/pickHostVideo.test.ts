import Toast from "react-native-toast-message";

import { formatFileSize, pickHostVideo } from "../../src/lib/pickHostVideo.ts";
import { pickLocalVideo } from "../../src/lib/pickLocalVideo.ts";

jest.mock("../../src/lib/pickLocalVideo.ts", () => ({ pickLocalVideo: jest.fn() }));
jest.mock("react-native-toast-message", () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));

const mockPick = pickLocalVideo as jest.Mock;
const mockToast = Toast.show as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe("pickHostVideo", () => {
  it("maps a picked file to a shareable pick", async () => {
    mockPick.mockResolvedValue({ uri: "content://v/1", name: "a.mp4", size: 10 });
    await expect(pickHostVideo()).resolves.toEqual({
      uri: "content://v/1",
      label: "a.mp4",
      sizeBytes: 10,
    });
    expect(mockToast).not.toHaveBeenCalled();
  });

  it("returns null without a toast when the picker is dismissed", async () => {
    mockPick.mockResolvedValue(null);
    await expect(pickHostVideo()).resolves.toBeNull();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it.each([
    ["no name", { uri: "u", name: null, size: 10 }],
    ["no size", { uri: "u", name: "a.mp4", size: null }],
    ["zero size", { uri: "u", name: "a.mp4", size: 0 }],
  ])("rejects a file with %s", async (_case, file) => {
    mockPick.mockResolvedValue(file);
    await expect(pickHostVideo()).resolves.toBeNull();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ text1: "Can't share this file" })
    );
  });

  it("returns null with a toast when the picker fails", async () => {
    mockPick.mockRejectedValue(new Error("boom"));
    await expect(pickHostVideo()).resolves.toBeNull();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ text1: "Couldn't open the file picker" })
    );
  });
});

describe("formatFileSize", () => {
  it.each([
    [500, "500 B"],
    [1536, "1.5 KB"],
    [5 * 1024 * 1024, "5.0 MB"],
    [3 * 1024 ** 3, "3.0 GB"],
  ])("formats %d bytes as %s", (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });
});
