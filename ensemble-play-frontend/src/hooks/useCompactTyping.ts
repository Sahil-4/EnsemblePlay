import { useEffect, useState } from "react";
import { Keyboard, useWindowDimensions } from "react-native";

// Below this, video, strip, composer and keyboard leave no room for a message.
const COMPACT_HEIGHT = 700;

/** Whether the keyboard is open on a screen too short to show everything with it. */
export function useCompactTyping(): boolean {
  const { height } = useWindowDimensions();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true)),
      Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  return keyboardOpen && height < COMPACT_HEIGHT;
}
