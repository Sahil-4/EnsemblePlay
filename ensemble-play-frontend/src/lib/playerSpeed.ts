import { NativeModules } from "react-native";

type PlayerSpeedModule = { setSpeed: (speed: number) => void };

const native = NativeModules.PlayerSpeed as PlayerSpeedModule | undefined;

/**
 * Sets the video's speed, pitch kept. Any speed but 1 must be repeated at least every two
 * seconds or it ends. Android only: elsewhere nothing happens, and only seeks correct.
 */
export const setPlayerSpeed = (speed: number): void => native?.setSpeed(speed);
