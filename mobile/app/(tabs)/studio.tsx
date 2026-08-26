import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { Screen } from "@/components/Screen";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function StudioScreen() {
  return (
    <Screen>
      <Text style={styles.kicker}>Studio</Text>
      <Text style={styles.title}>Study before you paint.</Text>
      <Text style={styles.body}>
        Value studies, notan, crop, and grid tools will live here. They are not
        in this first encyclopedia launch, so this tab does not pretend they exist.
      </Text>
      <EmptyState
        title="Open a reference"
        body="Browse live approved painting references from wcwiki.org. Full Studio tools arrive in a later release."
        actionLabel="Browse references"
        onAction={() => router.push("/discover")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.teal,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    lineHeight: 38,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
});
