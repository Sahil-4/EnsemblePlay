import { useEffect, useRef, useState } from "react";
import { AccessibilityActionEvent, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { colors, fonts } from "@constants/theme.ts";
import { formatTime } from "../../lib/formatRoom.ts";

const ACCESSIBILITY_STEP_SECONDS = 10;

type SeekBarProps = {
  liveTime: number;
  duration: number;
  onSeek: (targetTime: number) => void;
  onDragChange: (dragging: boolean) => void;
};

// Not host-only: every viewer can seek for the room.
function SeekBar({ liveTime, duration, onSeek, onDragChange }: SeekBarProps) {
  const trackWidth = useSharedValue(0);
  const progress = duration > 0 ? Math.min(1, liveTime / duration) : 0;
  const [dragTime, setDragTime] = useState<number | null>(null);
  const isDragging = dragTime !== null;

  // Smooths the thumb between the player's ~250ms progress ticks. Bigger jumps (a
  // seek or a sync correction) snap instead, and nothing moves it during a drag.
  const animatedProgress = useSharedValue(progress);
  const prevLiveTimeRef = useRef(liveTime);

  useEffect(() => {
    const deltaSeconds = Math.abs(liveTime - prevLiveTimeRef.current);
    prevLiveTimeRef.current = liveTime;

    if (isDragging) return;

    if (deltaSeconds < 1.5) {
      animatedProgress.value = withTiming(progress, { duration: 250, easing: Easing.linear });
    } else {
      animatedProgress.value = progress;
    }
  }, [liveTime, progress, animatedProgress, isDragging]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    left: `${animatedProgress.value * 100}%`,
  }));

  // The video can change mid-drag, and then no gesture event reports the end.
  useEffect(() => () => onDragChange(false), [onDragChange]);

  const updateDrag = (time: number | null) => {
    setDragTime(time);
    onDragChange(time !== null);
  };

  const timeAt = (x: number) => {
    "worklet";
    if (trackWidth.value <= 0) return 0;
    return Math.min(1, Math.max(0, x / trackWidth.value)) * duration;
  };

  const preview = (x: number) => {
    "worklet";
    const time = timeAt(x);
    animatedProgress.value = time / duration;
    runOnJS(updateDrag)(time);
  };

  // `success` is false when the system or another gesture took the touch away.
  const seekOnRelease = (x: number, success: boolean) => {
    "worklet";
    if (success) runOnJS(onSeek)(timeAt(x));
  };

  const pan = Gesture.Pan()
    .enabled(duration > 0)
    .minDistance(0)
    .onBegin((event) => preview(event.x))
    .onUpdate((event) => preview(event.x))
    .onEnd((event, success) => seekOnRelease(event.x, success))
    .onFinalize(() => {
      runOnJS(updateDrag)(null);
    });

  // A pan needs movement to activate, so a still finger, however brief or long, only
  // ends as a tap. Racing them means exactly one of the two seeks.
  const tap = Gesture.Tap()
    .enabled(duration > 0)
    .maxDuration(60_000)
    .onEnd((event, success) => seekOnRelease(event.x, success));

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (duration <= 0) return;
    const step =
      event.nativeEvent.actionName === "increment"
        ? ACCESSIBILITY_STEP_SECONDS
        : -ACCESSIBILITY_STEP_SECONDS;
    onSeek(Math.min(duration, Math.max(0, liveTime + step)));
  };

  const shownTime = formatTime(dragTime ?? liveTime);

  return (
    <View style={styles.row}>
      <Text style={styles.time} importantForAccessibility="no" accessibilityElementsHidden>
        {shownTime}
      </Text>
      <GestureDetector gesture={Gesture.Race(pan, tap)}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Playback position"
          accessibilityHint="Seeks for everyone in the room"
          accessibilityValue={{ text: `${shownTime} of ${formatTime(duration)}` }}
          accessibilityActions={[
            { name: "increment", label: "Forward 10 seconds" },
            { name: "decrement", label: "Back 10 seconds" },
          ]}
          onAccessibilityAction={handleAccessibilityAction}
          style={styles.touchArea}
          onLayout={(e) => {
            trackWidth.value = e.nativeEvent.layout.width;
          }}
        >
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fillStyle]} />
          </View>
          <Animated.View style={[styles.thumb, thumbStyle]} />
        </View>
      </GestureDetector>
      <Text style={styles.time} importantForAccessibility="no" accessibilityElementsHidden>
        {formatTime(duration)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  touchArea: {
    flex: 1,
    height: 44,
    justifyContent: "center",
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.text3,
  },
  fill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: colors.brand,
  },
  thumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: colors.text,
  },
  time: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.text,
  },
});

export default SeekBar;
