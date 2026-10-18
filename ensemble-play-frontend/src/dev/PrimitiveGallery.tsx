import { ReactNode, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { colors, fonts } from "@constants/theme.ts";
import Logomark from "@components/Logo/Logomark.tsx";
import Wordmark from "@components/Logo/Wordmark.tsx";
import LogoLockup from "@components/Logo/LogoLockup.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import Button from "@components/Button/Button.tsx";
import Icon, { ICON_NAMES } from "@components/Icon/Icon.tsx";
import Chip from "@components/Chip/Chip.tsx";
import AppBar from "@components/AppBar/AppBar.tsx";
import Field from "@components/Field/Field.tsx";
import SegmentedControl from "@components/SegmentedControl/SegmentedControl.tsx";
import ConnStatus from "@components/ConnStatus/ConnStatus.tsx";
import BlockingOverlay from "@components/BlockingOverlay/BlockingOverlay.tsx";
import ConfirmSheet from "@components/ConfirmSheet/ConfirmSheet.tsx";

// TEMPORARY Phase 1 verification harness (ui-redesign-plan-27-08.md §10/§9.3).
// Renders every primitive from the brief together for on-device screenshot
// comparison against components.jsx. Not shipped UI — swapped in from App.tsx
// behind a __DEV__ flag, and trivially removable once Phase 2 lands real screens.
function PrimitiveGallery() {
  const [segment, setSegment] = useState("url");
  const [fieldValue, setFieldValue] = useState("Alex");
  const [codeValue, setCodeValue] = useState("X18C53Q");
  const [showOverlay, setShowOverlay] = useState<null | "brand" | "danger">(null);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Section title="Logo">
            <View style={styles.row}>
              <Logomark size={28} />
              <Logomark size={28} variant="mono" />
              <Wordmark size={22} />
            </View>
            <LogoLockup size={26} />
          </Section>

          <Section title="Avatar">
            <View style={styles.row}>
              <Avatar name="Alex" size={44} paletteIdx={0} online host />
              <Avatar name="Sam" size={44} paletteIdx={4} online />
              <Avatar name="Riya" size={44} paletteIdx={2} ring />
              <Avatar name="Jules" size={44} paletteIdx={3} />
            </View>
          </Section>

          <Section title="Button">
            <View style={styles.col}>
              <Button variant="primary">Primary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="soft">Soft</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </View>
          </Section>

          <Section title={`Icon (${ICON_NAMES.length})`}>
            <View style={styles.iconGrid}>
              {ICON_NAMES.map((name) => (
                <View key={name} style={styles.iconCell}>
                  <Icon name={name} size={20} />
                  <Text style={styles.iconLabel}>{name}</Text>
                </View>
              ))}
            </View>
          </Section>

          <Section title="Chip">
            <View style={styles.row}>
              <Chip tone="default">Default</Chip>
              <Chip tone="live">Live</Chip>
              <Chip tone="online">Online</Chip>
              <Chip tone="brand">Brand</Chip>
            </View>
          </Section>

          <Section title="AppBar">
            <View style={styles.bleed}>
              <AppBar title="Room title" subtitle="Subtitle text" back />
            </View>
          </Section>

          <Section title="Field">
            <View style={styles.col}>
              <Field
                label="Display name"
                value={fieldValue}
                onChangeText={setFieldValue}
                maxLength={16}
              />
              <Field
                label="Room code"
                value={codeValue}
                onChangeText={setCodeValue}
                mono
                maxLength={8}
              />
              <Field
                label="With error"
                value=""
                onChangeText={() => {}}
                error="Something went wrong"
              />
            </View>
          </Section>

          <Section title="SegmentedControl">
            <SegmentedControl
              value={segment}
              onChange={setSegment}
              options={[
                { id: "url", label: "Paste URL" },
                { id: "file", label: "From device", disabled: true },
              ]}
            />
          </Section>

          <Section title="ConnStatus">
            <View style={styles.row}>
              <ConnStatus state="connected" />
              <ConnStatus state="connecting" />
              <ConnStatus state="offline" />
            </View>
          </Section>

          <Section title="BlockingOverlay">
            <View style={styles.row}>
              <Button variant="ghost" small onPress={() => setShowOverlay("brand")}>
                Show brand
              </Button>
              <Button variant="ghost" small onPress={() => setShowOverlay("danger")}>
                Show danger
              </Button>
            </View>
          </Section>

          <Section title="ConfirmSheet">
            <Button variant="ghost" small onPress={() => setShowConfirm(true)}>
              Show sheet
            </Button>
          </Section>

          <Section title="Toast">
            <View style={styles.row}>
              <Button
                variant="ghost"
                small
                onPress={() =>
                  Toast.show({
                    type: "brand",
                    text1: "You are now the host",
                    props: { icon: "check" },
                  })
                }
              >
                Brand toast
              </Button>
              <Button
                variant="ghost"
                small
                onPress={() =>
                  Toast.show({
                    type: "default",
                    text1: "Room code copied",
                    props: { icon: "copy" },
                  })
                }
              >
                Default toast
              </Button>
            </View>
          </Section>
        </ScrollView>

        {showOverlay && (
          <BlockingOverlay
            tone={showOverlay}
            icon={showOverlay === "danger" ? "userX" : "door"}
            title={showOverlay === "danger" ? "Removed from room" : "Room ended"}
            body={
              showOverlay === "danger"
                ? "The host removed you from this room. You can join another anytime."
                : "The host closed this room. Thanks for watching together!"
            }
            cta="Back to home"
            onCtaPress={() => setShowOverlay(null)}
          />
        )}

        {showConfirm && (
          <ConfirmSheet
            icon="logout"
            title="Leave room?"
            body="You're the host — the next viewer will take over. If you're the last one here, the room closes for everyone."
            confirmLabel="Leave"
            onCancel={() => setShowConfirm(false)}
            onConfirm={() => setShowConfirm(false)}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text3,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  col: {
    gap: 12,
  },
  bleed: {
    marginHorizontal: -16,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  iconCell: {
    width: 64,
    alignItems: "center",
    gap: 4,
  },
  iconLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.text4,
    textAlign: "center",
  },
});

export default PrimitiveGallery;
