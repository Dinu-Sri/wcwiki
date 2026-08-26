import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
};

export function PrimaryButton({ label, onPress, variant = "primary" }: Props) {
  const isPrimary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, isPrimary ? styles.labelOnTeal : styles.labelTeal]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    alignItems: "center",
  },
  primary: {
    backgroundColor: colors.teal,
  },
  secondary: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.teal,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
  },
  labelOnTeal: {
    color: colors.textOnTeal,
  },
  labelTeal: {
    color: colors.teal,
  },
});
