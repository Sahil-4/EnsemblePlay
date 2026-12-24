import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";

/**
 * Runs `handler` on Android's hardware back and stops the event there, while
 * `enabled`. The newest registration wins, so this registers once per enable and
 * reads the latest `handler` from a ref: registering again on a re-render would
 * jump ahead of whatever opened on top.
 */
export function useHardwareBack(handler: () => void, enabled = true): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      handlerRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [enabled]);
}
