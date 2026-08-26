import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Article } from "@/src/api/types";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

type Props = {
  article: Article;
  onPress: () => void;
  compact?: boolean;
};

export function ArticleCard({ article, onPress, compact }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}
    >
      {article.coverImageUrl ? (
        <Image source={article.coverImageUrl} style={compact ? styles.compactImage : styles.image} contentFit="cover" />
      ) : (
        <View style={[compact ? styles.compactImage : styles.image, styles.placeholder]} />
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {article.title}
        </Text>
        {article.excerpt ? (
          <Text style={styles.excerpt} numberOfLines={2}>
            {article.excerpt}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  compact: {
    flex: 1,
  },
  pressed: {
    opacity: 0.92,
  },
  image: {
    width: "100%",
    height: 150,
    backgroundColor: colors.subtle,
  },
  compactImage: {
    width: "100%",
    height: 96,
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
    fontSize: 16,
    color: colors.textPrimary,
  },
  excerpt: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
