/**
 * @format
 */
/* global jest */
jest.mock("@react-native-community/netinfo", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@react-native-community/netinfo/jest/netinfo-mock")
);
jest.mock("@react-native-async-storage/async-storage", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@react-native-async-storage/async-storage/jest")
);
jest.mock("@react-native-clipboard/clipboard", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@react-native-clipboard/clipboard/jest/clipboard-mock")
);
jest.mock("react-native-permissions", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-permissions/mock")
);
