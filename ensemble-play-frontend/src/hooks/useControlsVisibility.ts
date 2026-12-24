import { useCallback, useEffect, useState } from "react";

export const CONTROLS_HIDE_DELAY_MS = 3000;

/**
 * Shows the player controls and hides them after 3 seconds without interaction.
 * While `pinned` (paused, dragging, something open, a screen reader) they stay
 * visible, and the 3 seconds start again once it ends.
 */
export function useControlsVisibility(pinned: boolean) {
  const [shown, setShown] = useState(true);
  // Changes on every interaction, only to restart the timer below.
  const [interaction, setInteraction] = useState(0);

  useEffect(() => {
    if (pinned) {
      setShown(true);
      return;
    }
    if (!shown) return;
    const timer = setTimeout(() => setShown(false), CONTROLS_HIDE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pinned, shown, interaction]);

  /** Shows the controls and restarts the timer. */
  const keepVisible = useCallback(() => {
    setShown(true);
    setInteraction((count) => count + 1);
  }, []);

  /** For a tap on the video. Does nothing while `pinned`. */
  const toggle = useCallback(() => {
    if (!pinned) setShown((value) => !value);
  }, [pinned]);

  return { visible: shown || pinned, keepVisible, toggle };
}
