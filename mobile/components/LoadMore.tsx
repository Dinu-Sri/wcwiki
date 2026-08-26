import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  visible: boolean;
  loading?: boolean;
  onPress: () => void;
};

export function LoadMore({ visible, loading, onPress }: Props) {
  if (!visible) return null;
  return (
    <Pressable onPress={onPress} disabled={loading} style={styles.button}>
      {loading ? (
        <ActivityIndicator color={colors.teal} />
      ) : (
        <Text style={styles.label}>Load more</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    alignItems: "center",
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  label: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
  },
});
