import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import LogoLockup from "@components/Logo/LogoLockup.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import Field from "@components/Field/Field.tsx";
import Button from "@components/Button/Button.tsx";
import Icon from "@components/Icon/Icon.tsx";
import { setPersistedProfile } from "../lib/profileStorage.ts";

type ProfileScreenProps = NativeStackScreenProps<RootStackParamList, "Profile">;

// Ported from screens-1.jsx's ScreenProfile — pick a display name + avatar
// color, persisted locally, then on to Home.
//
// Dropped from the source (flagged, not silent): the pencil/photo-upload
// button overlaid on the avatar preview. Avatars in this app are
// initials + gradient only (see Avatar's actual props) — there's no photo
// upload flow anywhere in scope, so a button implying one isn't built.
function Profile({ navigation }: ProfileScreenProps) {
  const [name, setName] = useState("");
  const [colorIdx, setColorIdx] = useState(0);

  const canSubmit = name.trim().length > 0;

  const handleSkip = () => {
    navigation.replace("Home");
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    await setPersistedProfile(name.trim(), colorIdx);
    navigation.replace("Home");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <LogoLockup size={20} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip"
          accessibilityHint="Continues to Home without saving a display name"
          onPress={handleSkip}
        >
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.heading}>What should everyone call you?</Text>
        <Text style={styles.subheading}>This shows on your bubble, badges and reactions.</Text>

        <View style={styles.avatarPreview}>
          <Avatar name={name} size={104} paletteIdx={colorIdx} />
        </View>

        <View style={styles.fieldWrap}>
          <Field
            label="Display name"
            value={name}
            onChangeText={(text) => setName(text.slice(0, 16))}
            placeholder="Your name"
            maxLength={16}
          />
        </View>

        <View>
          <Text style={styles.swatchLabel}>Your color</Text>
          <View style={styles.swatchRow}>
            {colors.avatars.map((_, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Avatar color ${i + 1}`}
                accessibilityHint="Selects this color for your avatar"
                accessibilityState={{ selected: i === colorIdx }}
                onPress={() => setColorIdx(i)}
              >
                <Avatar
                  decorative
                  size={40}
                  paletteIdx={i}
                  ring={i === colorIdx}
                  ringColor={colors.text}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.spacer} />

        <Button
          variant="primary"
          fullWidth
          disabled={!canSubmit}
          iconRight={<Icon name="arrow" size={18} color={colors.text} />}
          onPress={handleSubmit}
        >
          That's me
        </Button>
      </View>
    </SafeAreaView>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  skip: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.text,
    letterSpacing: -0.9,
    marginTop: 8,
    marginBottom: 6,
  },
  subheading: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
    marginBottom: 28,
  },
  avatarPreview: {
    alignItems: "center",
    marginVertical: 4,
    marginBottom: 22,
  },
  fieldWrap: {
    marginBottom: 24,
  },
  swatchLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
  },
  spacer: {
    flex: 1,
  },
});

export default Profile;
