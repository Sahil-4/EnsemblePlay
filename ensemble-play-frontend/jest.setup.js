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
jest.mock("@react-native-documents/picker", () => ({
  pick: jest.fn(),
  keepLocalCopy: jest.fn(),
  types: { video: "video/*" },
  errorCodes: { OPERATION_CANCELED: "OPERATION_CANCELED" },
  isErrorWithCode: () => false,
}));
jest.mock("react-native-permissions", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-native-permissions/mock")
);
// react-native-reanimated's own official `mock.js` still throws under Jest on
// this installed version (4.7.1, the new split-out react-native-worklets
// architecture) — its mock module unconditionally imports the real
// `./index`, which runs real native-module initialization as an import-time
// side effect regardless of the mock. Confirmed by reading the actual stack
// trace, not assumed. A minimal, self-contained stub covering exactly what
// this project's own first real usage (Room.tsx's scrubber) needs avoids
// touching the real package at all.
jest.mock("react-native-reanimated", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: { View, Text: View, Image: View, ScrollView: View },
    useSharedValue: (initial) => ({ value: initial }),
    useAnimatedStyle: (factory) => factory(),
    withTiming: (toValue) => toValue,
    withSpring: (toValue) => toValue,
    Easing: { linear: (t) => t, ease: (t) => t },
  };
});
