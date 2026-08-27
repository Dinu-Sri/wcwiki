import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { CommunityArtwork } from "@/src/api/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  artwork: CommunityArtwork;
  onPress: () => void;
  onVote?: () => void;
  rank?: number;
  compact?: boolean;
};

export function CommunityArtworkCard({ artwork, onPress, onVote, rank, compact }: Props) {
  const image = artwork.imageUrl || artwork.thumbnailUrl;
  const ratio =
    artwork.width && artwork.height && artwork.width > 0
      ? artwork.height / artwork.width
      : 1.15;

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onPress} style={styles.imageWrap}>
        {image ? (
          <Image
            source={image}
            style={[styles.image, compact && styles.imageCompact, { aspectRatio: 1 / ratio }]}
            contentFit="contain"
          />
        ) : (
          <View style={[styles.image, compact && styles.imageCompact, styles.placeholder]} />
        )}
        {rank === 1 ? (
          <View style={[styles.badge, styles.badgeGold]}>
            <Text style={styles.badgeLabel}>Top voted</Text>
          </View>
        ) : rank && rank > 1 ? (
          <View style={[styles.badge, styles.badgeMuted]}>
            <Text style={styles.badgeLabel}>#{rank}</Text>
          </View>
        ) : null}
      </Pressable>
      <View style={styles.metaRow}>
        {onVote ? (
          <Pressable onPress={onVote} hitSlop={8} style={styles.vote}>
            <Ionicons
              name={artwork.appreciated ? "heart" : "heart-outline"}
              size={14}
              color={artwork.appreciated ? colors.gold : colors.teal}
            />
            <Text style={styles.voteLabel}>
              {artwork.appreciateCount ? String(artwork.appreciateCount) : "Vote"}
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.voteLabel}>
            {artwork.appreciateCount ? String(artwork.appreciateCount) : ""}
          </Text>
        )}
        <Text style={styles.artist} numberOfLines={1}>
          {artwork.author.name}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
  },
  imageWrap: {
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: colors.subtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: "100%",
    backgroundColor: colors.subtle,
  },
  imageCompact: {
    maxHeight: 220,
  },
  placeholder: {
    height: 140,
    backgroundColor: colors.tealSoft,
  },
  badge: {
    position: "absolute",
    left: spacing.sm,
    top: spacing.sm,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  badgeGold: {
    backgroundColor: colors.gold,
  },
  badgeMuted: {
    backgroundColor: "rgba(32, 32, 30, 0.72)",
  },
  badgeLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 10,
    color: colors.textOnTeal,
    textTransform: "uppercase",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  vote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  voteLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 12,
    color: colors.teal,
  },
  artist: {
    flex: 1,
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
