import { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

/**
 * Bottom padding that follows the keyboard. Edge-to-edge drawing (RN 0.86, Android 15)
 * neutralises `adjustResize`, so a footer would otherwise stay hidden behind it.
 * An AVD only shows this with `show_ime_with_hard_keyboard` set to 1.
 */
function useKeyboardPadding() {
  const keyboard = useAnimatedKeyboard();
  return useAnimatedStyle(() => ({
    paddingBottom: keyboard.height.value,
  }));
}

export { useKeyboardPadding };
