import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import { colors, fonts } from "@constants/theme.ts";
import { useSharedMediaFill } from "@hooks/useSharedMediaFill.ts";
import { useSocketConnected } from "@hooks/useSocketConnected.ts";
import { useSourceSubmit } from "@hooks/useSourceSubmit.ts";
import Button from "../Button/Button.tsx";
import Icon from "../Icon/Icon.tsx";
import MediaCard from "../SharedMedia/MediaCard.tsx";
import { isPlayableUrl } from "../../lib/isPlayableUrl.ts";
import { formatFileSize, pickHostVideo } from "../../lib/pickHostVideo.ts";
import { isYouTubeLink, YOUTUBE_MESSAGE } from "../../lib/sharedMedia.ts";
import type { PendingLocalPick } from "@store/playbackStore.ts";

type SourceFormProps = {
  roomId: string;
  /** Fills in media that another app shared. */
  acceptShared?: boolean;
  /** Called once the server has accepted the new video. */
  onDone: () => void;
};

/** Sets the room's video from a link or a file on this phone. */
function SourceForm({ roomId, acceptShared = false, onDone }: SourceFormProps) {
  const connected = useSocketConnected();
  const { submitting, error, submit, clearError } = useSourceSubmit(roomId, onDone);

  const [url, setUrl] = useState("");
  const [focused, setFocused] = useState(false);
  const [linkProblem, setLinkProblem] = useState<string | null>(null);
  // A file from another app, which waits for Start watching. A picked one starts at once.
  const [file, setFile] = useState<PendingLocalPick | null>(null);
  // Which half the running or last submit came from, to show its state there.
  const [submitted, setSubmitted] = useState<"link" | "file">("link");

  const linkError = linkProblem ?? (submitted === "link" ? error : null);
  const fileError = submitted === "file" ? error : null;

  const handleUrlChange = (text: string) => {
    setUrl(text);
    setLinkProblem(null);
    clearError();
  };

  useSharedMediaFill({
    enabled: acceptShared,
    busy: submitting,
    onFill: (media) => {
      setFile(media.kind === "file" ? media.file : null);
      if (media.kind === "link") handleUrlChange(media.url);
      else clearError();
    },
  });

  const handlePaste = async () => {
    handleUrlChange((await Clipboard.getString()).trim());
  };

  const handleSubmitLink = () => {
    if (!url.trim() || !connected || submitting) return;
    if (!isPlayableUrl(url)) {
      setLinkProblem("Enter a valid http(s) link");
      return;
    }
    if (isYouTubeLink(url)) {
      setLinkProblem(YOUTUBE_MESSAGE);
      return;
    }
    setSubmitted("link");
    submit(url.trim());
  };

  const submitFile = (pick: PendingLocalPick) => {
    setLinkProblem(null);
    setSubmitted("file");
    submit(pick);
  };

  const handlePickFile = async () => {
    const pick = await pickHostVideo();
    if (!pick) return;
    if (!file) return submitFile(pick);
    clearError();
    setFile(pick);
  };

  const removeFile = () => {
    if (submitting) return;
    clearError();
    setFile(null);
  };

  return (
    <View style={styles.form}>
      {file ? (
        <>
          <Text style={styles.label}>Video</Text>
          <MediaCard
            media={{ kind: "file", file }}
            note={formatFileSize(file.sizeBytes)}
            removeLabel="Remove video"
            removeHint="Goes back to the link field"
            onRemove={removeFile}
          />
        </>
      ) : (
        <>
          <Text style={styles.label}>Video link</Text>
          <View
            style={[
              styles.field,
              focused && styles.fieldFocused,
              linkError !== null && styles.fieldError,
            ]}
          >
            <TextInput
              value={url}
              onChangeText={handleUrlChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={handleSubmitLink}
              editable={!submitting}
              placeholder="https://"
              placeholderTextColor={colors.text3}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              style={styles.input}
              accessibilityLabel="Video link"
              accessibilityHint="A direct http or https link to a video file"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Paste link"
              accessibilityHint="Fills in the link from your clipboard"
              disabled={submitting}
              onPress={handlePaste}
              style={styles.paste}
            >
              <Text style={styles.pasteText}>Paste</Text>
            </Pressable>
          </View>
          {linkError !== null && (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {linkError}
            </Text>
          )}
        </>
      )}
      <Button
        fullWidth
        disabled={(!file && !url.trim()) || !connected || submitting}
        onPress={file ? () => submitFile(file) : handleSubmitLink}
        style={styles.button}
      >
        {submitting && (file || submitted === "link") ? "Starting…" : "Start watching"}
      </Button>
      <Text style={styles.or}>or</Text>
      <Button
        variant="soft"
        fullWidth
        disabled={!connected || submitting}
        icon={<Icon name="folder" size={20} color={colors.text} />}
        onPress={handlePickFile}
        style={styles.button}
      >
        {file
          ? "Choose another file"
          : submitting && submitted === "file"
            ? "Starting…"
            : "Choose from this phone"}
      </Button>
      {fileError !== null && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {fileError}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text2,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 6,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  fieldFocused: {
    borderColor: colors.brand,
  },
  fieldError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    height: 44,
    padding: 0,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  paste: {
    height: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  pasteText: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.brand,
  },
  button: {
    height: 54,
  },
  or: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
    textAlign: "center",
  },
  error: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.error,
  },
});

export default SourceForm;
