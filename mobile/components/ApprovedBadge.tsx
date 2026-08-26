import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing } from "@/theme/tokens";

export function ApprovedBadge() {
  return (
    <View style={styles.row}>
      <Text style={styles.star}>★</Text>
      <Text style={styles.label}>Approved Painting Reference</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  star: {
    color: colors.gold,
    fontSize: 13,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.gold,
  },
});
