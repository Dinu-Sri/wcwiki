import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Artist } from "@/src/api/types";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

type Props = {
  artist: Artist;
  onPress: () => void;
};

export function ArtistCard({ artist, onPress }: Props) {
  const life =
    artist.birthYear && artist.deathYear
      ? `${artist.birthYear}–${artist.deathYear}`
      : artist.birthYear
        ? `b. ${artist.birthYear}`
        : "";

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {artist.imageUrl ? (
        <Image source={artist.imageUrl} style={styles.image} contentFit="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]} />
      )}
      <View style={styles.body}>
        <Text style={styles.name}>{artist.name}</Text>
        <Text style={styles.meta}>
          {[artist.nationality, life].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  pressed: {
    opacity: 0.92,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.subtle,
  },
  placeholder: {
    backgroundColor: colors.tealSoft,
  },
  body: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
