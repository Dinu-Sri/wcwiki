import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Painting } from "@/src/api/types";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

type Props = {
  painting: Painting;
  onPress: () => void;
};

export function ArtworkCard({ painting, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {painting.imageUrl ? (
        <Image source={painting.imageUrl} style={styles.image} contentFit="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]} />
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {painting.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[painting.artist?.name, painting.year].filter(Boolean).join(" · ")}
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
  placeholder: {
    backgroundColor: colors.tealSoft,
  },
  body: {
    padding: spacing.md,
  },
  title: {
    fontFamily: fonts.serifSemibold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
