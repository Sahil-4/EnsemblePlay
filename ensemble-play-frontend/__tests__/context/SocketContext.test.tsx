import { act, render } from "@testing-library/react-native";
import NetInfo from "@react-native-community/netinfo";

import ConnStatus from "../../src/components/ConnStatus/ConnStatus.tsx";
import { SocketProvider } from "../../src/context/SocketContext.tsx";

jest.mock("../../src/components/Icon/Icon.tsx", () => () => null);

const addEventListener = NetInfo.addEventListener as jest.Mock;

it("says offline only while the phone has no network", async () => {
  const stopListening = jest.fn();
  addEventListener.mockReturnValue(stopListening);
  const { getByText, unmount } = await render(
    <SocketProvider>
      <ConnStatus />
    </SocketProvider>
  );
  const [listener] = addEventListener.mock.calls[0];
  const report = (isConnected: boolean | null) => act(async () => listener({ isConnected }));

  // Not known yet.
  await report(null);
  getByText("Connecting…");
  await report(false);
  getByText("You're offline");
  await report(true);
  getByText("Connecting…");

  await unmount();
  expect(stopListening).toHaveBeenCalledTimes(1);
});
