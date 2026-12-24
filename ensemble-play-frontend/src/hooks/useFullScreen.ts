import { useCallback, useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type {
  NativeStackNavigationOptions,
  NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type { RootStackParamList } from "../navigation/types.ts";

const FULL_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  orientation: "landscape",
  statusBarHidden: true,
  navigationBarHidden: true,
};

// Spelled out because `undefined` would override the navigator's own portrait default.
const NORMAL_OPTIONS: NativeStackNavigationOptions = {
  orientation: "portrait_up",
  statusBarHidden: false,
  navigationBarHidden: false,
};

/**
 * Turns the current screen into landscape without system bars, and back.
 * Hardware back leaves full screen first. Portrait and the bars are restored on
 * `exit` and on unmount. Callers must restyle the video in place: moving or
 * remounting it would reload the stream.
 */
export function useFullScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [isFullScreen, setIsFullScreen] = useState(false);

  const enter = useCallback(() => setIsFullScreen(true), []);
  const exit = useCallback(() => setIsFullScreen(false), []);

  useEffect(() => {
    if (!isFullScreen) return;
    navigation.setOptions(FULL_SCREEN_OPTIONS);
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setIsFullScreen(false);
      return true;
    });
    return () => {
      subscription.remove();
      navigation.setOptions(NORMAL_OPTIONS);
    };
  }, [isFullScreen, navigation]);

  return { isFullScreen, enter, exit };
}
