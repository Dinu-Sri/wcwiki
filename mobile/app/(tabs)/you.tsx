import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { Screen } from "@/components/Screen";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function YouScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>You</Text>
        <IconButton
          name="settings-outline"
          accessibilityLabel="Settings"
          onPress={() => router.push("/settings")}
        />
      </View>
      <EmptyState
        title="Your watercolor space"
        body="Sign in will use the same wcwiki.org account. Saved references, studies, and projects will live here after authentication is wired."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xxl,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 40,
    color: colors.textPrimary,
  },
});
