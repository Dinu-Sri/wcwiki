import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { deleteAccount } from "@/src/api/community";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

const LINKS = [
  { label: "About wcWIKI", url: "https://wcwiki.org/about" },
  { label: "Terms of Use", url: "https://wcwiki.org/terms" },
  { label: "Community Guidelines", url: "https://wcwiki.org/community-guidelines" },
  { label: "Child Safety", url: "https://wcwiki.org/child-safety" },
  { label: "Privacy Policy", url: "https://wcwiki.org/privacy" },
  { label: "Delete account (web)", url: "https://wcwiki.org/account-deletion" },
];

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  return (
    <Screen edges={["top", "bottom"]}>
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
      {user ? (
        <>
          <Text style={styles.kicker}>ACCOUNT</Text>
          <Pressable
            onPress={async () => {
              await signOut();
              router.replace(route("/auth/login"));
            }}
            style={styles.row}
          >
            <Text style={styles.signOut}>Sign out</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              Alert.alert(
                "Delete account?",
                "This removes your community paintings, follows, saves, and login. Encyclopedia edits you made as an editor stay in the catalog, attributed to a deleted member.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete account",
                    style: "destructive",
                    onPress: async () => {
                      try {
                        await deleteAccount();
                        await signOut();
                        router.replace(route("/auth/login"));
                      } catch {
                        Alert.alert("Could not delete", "Try again or email contact@wcwiki.org.");
                      }
                    },
                  },
                ]
              )
            }
            style={styles.row}
          >
            <Text style={styles.signOut}>Delete account</Text>
          </Pressable>
        </>
      ) : null}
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
        <Text style={styles.metaText}>Version 0.1.6</Text>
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
  signOut: {
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
    color: colors.error,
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
