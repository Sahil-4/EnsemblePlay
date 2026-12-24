import type { SharedMedia } from "@store/sharedMediaStore.ts";
import ConfirmSheet from "../ConfirmSheet/ConfirmSheet.tsx";
import { mediaName } from "../../lib/mediaName.ts";
import { shortenMiddle } from "../../lib/sourceTitle.ts";

type SharedMediaDialogProps = {
  media: SharedMedia;
  isHost: boolean;
  onChangeVideo: () => void;
  onStartNewRoom: () => void;
  onCancel: () => void;
};

const MAX_NAME_LENGTH = 40;

/** Asks someone in a room what to do with a video that another app shared. */
function SharedMediaDialog({
  media,
  isHost,
  onChangeVideo,
  onStartNewRoom,
  onCancel,
}: SharedMediaDialogProps) {
  const name = shortenMiddle(mediaName(media), MAX_NAME_LENGTH);

  if (isHost) {
    return (
      <ConfirmSheet
        icon="film"
        title="Watch this video?"
        body={`${name}\n\nA new room ends this one for everyone in it.`}
        confirmLabel="Change this room's video"
        alternativeLabel="Start a new room"
        danger={false}
        onConfirm={onChangeVideo}
        onAlternative={onStartNewRoom}
        onCancel={onCancel}
        onBack={onCancel}
      />
    );
  }
  return (
    <ConfirmSheet
      icon="door"
      title="Leave this room?"
      body={`${name}\n\nTo watch this video, you leave this room and start your own.`}
      confirmLabel="Leave"
      onConfirm={onStartNewRoom}
      onCancel={onCancel}
      onBack={onCancel}
    />
  );
}

export default SharedMediaDialog;
