import { useEffect } from "react";
import { AppState } from "react-native";
import { useAnimatedKeyboard, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

// Less than a pixel: enough for Reanimated to see a new style, too little to see on screen.
const NUDGE = 0.01;

/**
 * Bottom padding that follows the keyboard. Edge-to-edge drawing (RN 0.86, Android 15)
 * neutralises `adjustResize`, so a footer would otherwise stay hidden behind it.
 * An AVD only shows this with `show_ime_with_hard_keyboard` set to 1.
 * `closed` is the padding without a keyboard, `gap` the space kept above an open one.
 */
function useKeyboardPadding(closed = 0, gap = 0) {
  const { height } = useAnimatedKeyboard();
  const nudge = useSharedValue(0);

  // A system dialog (permission prompt, file picker) pauses the app while the keyboard
  // is still closing. The last height then never reaches the view, so it is drawn again
  // on return.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") nudge.value = nudge.value === 0 ? NUDGE : 0;
    });
    return () => subscription.remove();
  }, [nudge]);

  return useAnimatedStyle(() => ({
    paddingBottom: Math.max(closed, height.value + gap) + nudge.value,
  }));
}

export { useKeyboardPadding };
