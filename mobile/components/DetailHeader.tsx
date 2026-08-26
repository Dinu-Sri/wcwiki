import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing } from "@/theme/tokens";

type Props = {
  title?: string;
  actions?: ReactNode;
};

export function DetailHeader({ title, actions }: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={10}
        style={styles.back}
      >
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        <Text style={styles.backLabel}>Back</Text>
      </Pressable>
      {title ? (
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={styles.spacer} />
      )}
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
  },
  backLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  title: {
    flex: 1,
    textAlign: "right",
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textTertiary,
    marginLeft: spacing.md,
  },
  spacer: {
    flex: 1,
  },
  actions: {
    marginLeft: spacing.md,
  },
});
