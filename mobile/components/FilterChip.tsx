import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

export function FilterChip({ label, selected = false, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.chip, selected ? styles.selected : styles.idle]}
    >
      <Text style={[styles.label, selected ? styles.labelSelected : styles.labelIdle]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
  },
  selected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  idle: {
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
  },
  labelSelected: {
    color: colors.textOnTeal,
  },
  labelIdle: {
    color: colors.textPrimary,
  },
});
