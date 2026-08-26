import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Reference } from "@/src/api/types";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

type Props = {
  reference: Reference;
  onPress: () => void;
};

export function ReferenceCard({ reference, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image
        source={reference.thumbnailUrl || reference.previewUrl}
        style={styles.image}
        contentFit="cover"
      />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {reference.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {reference.category || "Reference"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  pressed: {
    opacity: 0.92,
  },
  image: {
    width: "100%",
    height: 140,
    backgroundColor: colors.subtle,
  },
  body: {
    padding: spacing.md,
  },
  title: {
    fontFamily: fonts.serifSemibold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.teal,
    marginTop: 4,
  },
});
