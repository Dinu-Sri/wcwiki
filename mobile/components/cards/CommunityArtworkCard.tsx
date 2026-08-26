import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CommunityArtwork } from "@/src/api/types";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

type Props = {
  artwork: CommunityArtwork;
  onPress: () => void;
  compact?: boolean;
};

export function CommunityArtworkCard({ artwork, onPress, compact }: Props) {
  const image = artwork.imageUrl || artwork.thumbnailUrl;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.authorRow}>
        {artwork.author.imageUrl ? (
          <Image source={artwork.author.imageUrl} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]} />
        )}
        <View style={styles.authorText}>
          <Text style={styles.authorName} numberOfLines={1}>
            {artwork.author.name}
          </Text>
          {artwork.author.username ? (
            <Text style={styles.handle} numberOfLines={1}>
              @{artwork.author.username}
            </Text>
          ) : null}
        </View>
      </View>
      {image ? (
        <Image
          source={image}
          style={compact ? styles.imageCompact : styles.image}
          contentFit="cover"
        />
      ) : (
        <View style={[compact ? styles.imageCompact : styles.image, styles.placeholder]} />
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {artwork.title}
        </Text>
        {artwork.note ? (
          <Text style={styles.note} numberOfLines={2}>
            {artwork.note}
          </Text>
        ) : null}
        {artwork.reference ? (
          <Text style={styles.ref} numberOfLines={1}>
            Reference: {artwork.reference.title}
          </Text>
        ) : null}
        <Text style={styles.meta}>
          {artwork.appreciateCount} appreciate · {artwork.saveCount} saved
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.card,
  },
  pressed: {
    opacity: 0.94,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.subtle,
  },
  avatarFallback: {
    backgroundColor: colors.tealSoft,
  },
  authorText: {
    flex: 1,
  },
  authorName: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  handle: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  image: {
    width: "100%",
    height: 220,
    backgroundColor: colors.subtle,
  },
  imageCompact: {
    width: "100%",
    height: 120,
    backgroundColor: colors.subtle,
  },
  placeholder: {
    backgroundColor: colors.tealSoft,
  },
  body: {
    padding: spacing.lg,
  },
  title: {
    fontFamily: fonts.serifSemibold,
    fontSize: 20,
    color: colors.textPrimary,
  },
  note: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 4,
  },
  ref: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.teal,
    marginTop: spacing.sm,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
});
