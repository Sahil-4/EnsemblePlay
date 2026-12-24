import ConfirmSheet from "../ConfirmSheet/ConfirmSheet.tsx";
import type { ViewerData } from "../../types/socket.types.ts";

type RoomDialogsProps = {
  isHost: boolean;
  othersCount: number;
  exitVisible: boolean;
  onCancelExit: () => void;
  onConfirmExit: () => void;
  removeTarget: ViewerData | null;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
  sizeMismatch: boolean;
  onPickAgain: () => void;
  onUseAnyway: () => void;
  onDismissMismatch: () => void;
};

/** The room's confirm dialogs. The last one opened is on top. */
function RoomDialogs({
  isHost,
  othersCount,
  exitVisible,
  onCancelExit,
  onConfirmExit,
  removeTarget,
  onCancelRemove,
  onConfirmRemove,
  sizeMismatch,
  onPickAgain,
  onUseAnyway,
  onDismissMismatch,
}: RoomDialogsProps) {
  const others = `${othersCount} other ${othersCount === 1 ? "person" : "people"}`;

  return (
    <>
      {sizeMismatch && (
        <ConfirmSheet
          icon="alert"
          title="File size doesn't match"
          body="This file's size doesn't match the host's — playback may drift."
          cancelLabel="Pick again"
          confirmLabel="Use anyway"
          danger={false}
          onCancel={onPickAgain}
          onConfirm={onUseAnyway}
          onBack={onDismissMismatch}
        />
      )}

      {removeTarget && (
        <ConfirmSheet
          icon="userX"
          title={`Remove ${removeTarget.displayName}?`}
          body="They'll be disconnected from this room immediately."
          confirmLabel="Remove"
          onCancel={onCancelRemove}
          onConfirm={onConfirmRemove}
          onBack={onCancelRemove}
        />
      )}

      {exitVisible && (
        <ConfirmSheet
          icon="door"
          title={isHost ? "End room?" : "Leave room?"}
          body={
            !isHost
              ? "You can rejoin later with the room code."
              : othersCount > 0
                ? `This ends the watch party for everyone — including the ${others} here.`
                : "This ends the watch party for everyone here."
          }
          confirmLabel={isHost ? "End room" : "Leave"}
          onCancel={onCancelExit}
          onConfirm={onConfirmExit}
          onBack={onCancelExit}
        />
      )}
    </>
  );
}

export default RoomDialogs;
