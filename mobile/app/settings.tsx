import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { colors, fonts, spacing } from "@/theme/tokens";

const LINKS = [
  { label: "About wcWIKI", url: "https://wcwiki.org/about" },
  { label: "Terms", url: "https://wcwiki.org/terms" },
  { label: "Privacy Policy", url: "https://wcwiki.org/privacy" },
];

export default function SettingsScreen() {
  return (
    <Screen>
      <Pressable
        onPress={() => router.back()}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        <Text style={styles.backLabel}>Back</Text>
      </Pressable>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.kicker}>ABOUT</Text>
      {LINKS.map((item) => (
        <Pressable
          key={item.url}
          onPress={() => Linking.openURL(item.url)}
          style={styles.row}
        >
          <Text style={styles.rowLabel}>{item.label}</Text>
          <Ionicons name="open-outline" size={18} color={colors.textTertiary} />
        </Pressable>
      ))}
      <View style={styles.meta}>
        <Text style={styles.metaText}>wcWIKI for Android</Text>
        <Text style={styles.metaText}>Version 0.1.0 · encyclopedia preview</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  backLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 36,
    color: colors.textPrimary,
    marginBottom: spacing.xxl,
  },
  kicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  meta: {
    marginTop: spacing.xxxl,
  },
  metaText: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textTertiary,
    marginBottom: 4,
  },
});
