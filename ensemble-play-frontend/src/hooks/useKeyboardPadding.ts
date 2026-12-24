import { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

/**
 * Bottom padding that follows the keyboard. Edge-to-edge drawing (RN 0.86, Android 15)
 * neutralises `adjustResize`, so a footer would otherwise stay hidden behind it.
 * An AVD only shows this with `show_ime_with_hard_keyboard` set to 1.
 * `closed` is the padding without a keyboard, `gap` the space kept above an open one.
 */
function useKeyboardPadding(closed = 0, gap = 0) {
  const keyboard = useAnimatedKeyboard();
  return useAnimatedStyle(() => ({
    paddingBottom: Math.max(closed, keyboard.height.value + gap),
  }));
}

export { useKeyboardPadding };
