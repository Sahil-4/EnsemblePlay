/**
 * @format
 */
/* global jest */
jest.mock("@react-native-community/netinfo", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@react-native-community/netinfo/jest/netinfo-mock"),
);
