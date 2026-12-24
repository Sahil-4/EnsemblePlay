import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import Avatar from "@components/Avatar/Avatar.tsx";
import Button from "@components/Button/Button.tsx";
import TextButton from "@components/Button/TextButton.tsx";
import Field from "@components/Field/Field.tsx";
import LogoLockup from "@components/Logo/LogoLockup.tsx";
import ScreenHeader from "@components/ScreenHeader/ScreenHeader.tsx";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useSharedMediaExit } from "@hooks/useSharedMediaExit.ts";
import {
  getPersistedAvatarColorIdx,
  getPersistedDisplayName,
  setPersistedProfile,
} from "../lib/profileStorage.ts";

type ProfileScreenProps = NativeStackScreenProps<RootStackParamList, "Profile">;

const MAX_NAME_LENGTH = 16;

function Profile({ navigation }: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  // On first start Profile is the only screen; otherwise Home or Join opened it.
  const [editing] = useState(() => navigation.canGoBack());
  const [name, setName] = useState("");
  const [colorIdx, setColorIdx] = useState(0);
  useSharedMediaExit("Profile");

  useEffect(() => {
    let active = true;
    Promise.all([getPersistedDisplayName(), getPersistedAvatarColorIdx()]).then(
      ([savedName, savedColorIdx]) => {
        if (!active) return;
        setName(savedName ?? "");
        setColorIdx(savedColorIdx ?? 0);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const leave = () => {
    if (editing) navigation.goBack();
    else navigation.replace("Home");
  };

  const trimmedName = name.trim();
  const handleSave = async () => {
    if (!trimmedName) return;
    await setPersistedProfile(trimmedName, colorIdx);
    leave();
  };

  const keyboardPadding = useKeyboardPadding(Math.max(20, insets.bottom + 8), 12);

  return (
    <Animated.View style={[styles.container, { paddingTop: insets.top }, keyboardPadding]}>
      {editing ? (
        <ScreenHeader title="Your profile" onBack={leave} />
      ) : (
        <View style={styles.topBar}>
          <LogoLockup size={26} />
          <TextButton hint="Continues to Home without a name" onPress={leave}>
            Skip
          </TextButton>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!editing && (
          <Text style={styles.heading} accessibilityRole="header">
            What should everyone call you?
          </Text>
        )}
        <View style={styles.preview}>
          <Avatar name={name} size={72} paletteIdx={colorIdx} />
        </View>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="Name"
          maxLength={MAX_NAME_LENGTH}
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={handleSave}
          accessibilityLabel="Your name"
          accessibilityHint="Everyone in a room sees it"
        />
        <View>
          <Text style={styles.label}>Your colour</Text>
          <View style={styles.swatches}>
            {colors.avatars.map((color, i) => (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel={`Colour ${i + 1}`}
                accessibilityHint="Uses this colour for your picture"
                accessibilityState={{ selected: i === colorIdx }}
                onPress={() => setColorIdx(i)}
                style={styles.swatch}
              >
                <Avatar
                  decorative
                  size={36}
                  paletteIdx={i}
                  ring={i === colorIdx}
                  ringColor={colors.text}
                />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button fullWidth disabled={!trimmedName} onPress={handleSave} style={styles.save}>
          {editing ? "Save" : "Continue"}
        </Button>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    paddingHorizontal: 20,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 24,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.5,
    color: colors.text,
  },
  preview: {
    alignItems: "center",
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text2,
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    // Two rows of four.
    width: 216,
    marginTop: 8,
    // Lines the circles, not their touch areas, up with the text.
    marginLeft: -6,
  },
  swatch: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  save: {
    height: 54,
  },
});

export default Profile;
