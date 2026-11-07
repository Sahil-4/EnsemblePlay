import { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

// RN 0.86 + Android 15 draw edge-to-edge by default, which neutralizes
// AndroidManifest.xml's windowSoftInputMode="adjustResize" — the OS no
// longer shrinks the window for the keyboard, so a fixed footer/button
// below a focused TextInput can end up hidden behind it with no way to
// reach it. useAnimatedKeyboard() tracks the live IME inset regardless,
// so padding a screen's own bottom by it restores the adjustResize-like
// behavior manually. Reproduce with a real soft keyboard forced on, e.g.
// `adb shell settings put secure show_ime_with_hard_keyboard 1` on an
// AVD — its default host-keyboard passthrough hides this bug entirely.
function useKeyboardPadding() {
  const keyboard = useAnimatedKeyboard();
  return useAnimatedStyle(() => ({
    paddingBottom: keyboard.height.value,
  }));
}

export { useKeyboardPadding };
