import { Image } from "expo-image";
import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing } from "@/theme/tokens";

type Props = {
  subtitle?: string;
  actions?: ReactNode;
};

export function BrandHeader({
  subtitle = "The Watercolor Art Encyclopedia",
  actions,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.brand}>
        <Image
          source={require("../assets/images/logo.webp")}
          style={styles.logo}
          contentFit="contain"
        />
        <View>
          <Text style={styles.wordmark}>wcWIKI</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  logo: {
    width: 36,
    height: 36,
  },
  wordmark: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.sansRegular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
});
