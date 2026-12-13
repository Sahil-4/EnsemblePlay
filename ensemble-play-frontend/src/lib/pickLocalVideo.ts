import { errorCodes, isErrorWithCode, pick, types } from "@react-native-documents/picker";

export type PickedVideo = {
  uri: string;
  name: string | null;
  /** Null when the provider does not report a size. */
  size: number | null;
};

/**
 * Opens the system document picker for a video. Uses `open` mode with
 * long-term access: plain `pick()` returns a Photo Picker URI whose grant dies
 * with the process, while this one survives an app restart (Stage 1 spike).
 * Resolves to null when the user dismisses the picker; other failures throw.
 */
export async function pickLocalVideo(): Promise<PickedVideo | null> {
  try {
    const [file] = await pick({
      mode: "open",
      requestLongTermAccess: true,
      type: types.video,
    });
    if (!file) return null;
    return { uri: file.uri, name: file.name, size: file.size };
  } catch (error) {
    if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) return null;
    throw error;
  }
}
