import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { asSlug, fetchArticle } from "@/src/api/encyclopedia";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function ArticleDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useAsync(() => fetchArticle(asSlug(slug)), [slug]);

  return (
    <Screen>
      <DetailHeader />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          {data.coverImageUrl ? (
            <Image source={data.coverImageUrl} style={styles.hero} contentFit="cover" />
          ) : null}
          <Text style={styles.kicker}>Article</Text>
          <Text style={styles.title}>{data.title}</Text>
          <Text style={styles.meta}>
            {[data.authorName, data.tags[0]].filter(Boolean).join(" · ")}
          </Text>
          <Text style={styles.body}>{data.bodyText || data.excerpt}</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: 200,
    borderRadius: radii.lg,
    backgroundColor: colors.subtle,
    marginBottom: spacing.lg,
  },
  kicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 12,
    color: colors.teal,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
  },
});
