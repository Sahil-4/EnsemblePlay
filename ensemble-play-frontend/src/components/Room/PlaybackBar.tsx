import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import GradientFill from "../GradientFill/GradientFill.tsx";
import { formatTime } from "../../lib/formatRoom.ts";

type PlaybackBarProps = {
  isPlaying: boolean;
  liveTime: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (targetTime: number) => void;
};

// Not host-only: every viewer can play, pause and seek for the room.
function PlaybackBar({ isPlaying, liveTime, duration, onTogglePlay, onSeek }: PlaybackBarProps) {
  const trackWidth = useSharedValue(0);
  const progress = duration > 0 ? Math.min(1, liveTime / duration) : 0;
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPreviewTime, setScrubPreviewTime] = useState<number | null>(null);

  // Smooths the thumb between the player's ~250ms progress ticks. Bigger jumps (a
  // seek or a sync correction) snap instead, and nothing moves it during a drag.
  const animatedProgress = useSharedValue(progress);
  const prevLiveTimeRef = useRef(liveTime);

  useEffect(() => {
    const deltaSeconds = Math.abs(liveTime - prevLiveTimeRef.current);
    prevLiveTimeRef.current = liveTime;

    if (isScrubbing) return;

    if (deltaSeconds < 1.5) {
      animatedProgress.value = withTiming(progress, { duration: 250, easing: Easing.linear });
    } else {
      animatedProgress.value = progress;
    }
  }, [liveTime, progress, animatedProgress, isScrubbing]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    left: `${animatedProgress.value * 100}%`,
  }));

  const clampFraction = (x: number) => {
    "worklet";
    if (trackWidth.value <= 0) return 0;
    return Math.min(1, Math.max(0, x / trackWidth.value));
  };

  const panGesture = Gesture.Pan()
    .hitSlop({ top: 16, bottom: 16 })
    // A tap never travels the default activation distance, so it would not seek.
    .minDistance(0)
    .onBegin((event) => {
      if (duration <= 0) return;
      runOnJS(setIsScrubbing)(true);
      const fraction = clampFraction(event.x);
      animatedProgress.value = fraction;
      runOnJS(setScrubPreviewTime)(fraction * duration);
    })
    .onUpdate((event) => {
      if (duration <= 0) return;
      const fraction = clampFraction(event.x);
      animatedProgress.value = fraction;
      runOnJS(setScrubPreviewTime)(fraction * duration);
    })
    .onEnd((event) => {
      if (duration <= 0) {
        runOnJS(setIsScrubbing)(false);
        return;
      }
      const fraction = clampFraction(event.x);
      runOnJS(onSeek)(fraction * duration);
      runOnJS(setIsScrubbing)(false);
    })
    .onFinalize(() => {
      runOnJS(setIsScrubbing)(false);
    });

  return (
    <View style={styles.playbackBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? "Pause" : "Play"}
        accessibilityHint={
          isPlaying
            ? "Pauses playback for everyone in the room"
            : "Resumes playback for everyone in the room"
        }
        onPress={onTogglePlay}
        style={styles.playButton}
      >
        <GradientFill colors={colors.gradient as [string, string]} borderRadius={21} />
        <Icon name={isPlaying ? "pause" : "play"} size={20} color={colors.text} />
      </Pressable>

      <GestureDetector gesture={panGesture}>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel="Playback position"
          accessibilityHint="Drag or tap a point on the bar to seek there for everyone"
          style={styles.scrubberTrack}
          onLayout={(e) => {
            trackWidth.value = e.nativeEvent.layout.width;
          }}
        >
          <Animated.View style={[styles.scrubberFill, fillStyle]} />
          <Animated.View style={[styles.scrubberThumb, thumbStyle]} />
        </View>
      </GestureDetector>

      <Text style={styles.timeText}>
        {formatTime(isScrubbing && scrubPreviewTime !== null ? scrubPreviewTime : liveTime)} /{" "}
        {formatTime(duration)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  playbackBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  playButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  scrubberTrack: {
    flex: 1,
    height: 5,
    borderRadius: 4,
    backgroundColor: colors.surface3,
    justifyContent: "center",
  },
  scrubberFill: {
    position: "absolute",
    left: 0,
    top: 0,
    height: "100%",
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  scrubberThumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: colors.text,
  },
  timeText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text2,
    minWidth: 92,
    textAlign: "right",
  },
});

export default PlaybackBar;
