import { Share } from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";

import { buildInviteMessage, copyRoomCode, shareInvite } from "../../src/lib/shareInvite.ts";

jest.mock("react-native-toast-message", () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));

const mockToast = Toast.show as jest.Mock;
const mockShare = jest.spyOn(Share, "share");

beforeEach(() => jest.clearAllMocks());

describe("shareInvite", () => {
  it("puts the code and the link in the message", () => {
    expect(buildInviteMessage("5GXVTI1B")).toBe(
      "Watch with me on EnsemblePlay. Room code: 5GXVTI1B\nensembleplay://room/5GXVTI1B"
    );
  });

  it("opens the share menu with the message", async () => {
    mockShare.mockResolvedValue({ action: "sharedAction" });
    await shareInvite("5GXVTI1B");
    expect(mockShare).toHaveBeenCalledWith({ message: buildInviteMessage("5GXVTI1B") });
    expect(mockToast).not.toHaveBeenCalled();
  });

  it("stays quiet when the menu is dismissed", async () => {
    mockShare.mockResolvedValue({ action: "dismissedAction" });
    await shareInvite("5GXVTI1B");
    expect(mockToast).not.toHaveBeenCalled();
  });

  it("shows a toast when the menu can't open", async () => {
    mockShare.mockRejectedValue(new Error("boom"));
    await expect(shareInvite("5GXVTI1B")).resolves.toBeUndefined();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ text1: "Couldn't open the share menu" })
    );
  });
});

describe("copyRoomCode", () => {
  it("copies the code and says so", () => {
    copyRoomCode("5GXVTI1B");
    expect(Clipboard.setString).toHaveBeenCalledWith("5GXVTI1B");
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ text1: "Room code copied" }));
  });
});
