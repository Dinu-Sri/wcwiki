import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { asSlug, fetchPainting } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function PaintingDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useAsync(() => fetchPainting(asSlug(slug)), [slug]);

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          {data.imageUrl ? (
            <Image source={data.imageUrl} style={styles.hero} contentFit="contain" />
          ) : null}
          <Text style={styles.title}>{data.title}</Text>
          {data.artist ? (
            <Pressable onPress={() => router.push(route(`/artist/${data.artist!.slug}`))}>
              <Text style={styles.artist}>{data.artist.name}</Text>
            </Pressable>
          ) : null}
          <Text style={styles.meta}>
            {[data.year, data.medium, data.surface].filter(Boolean).join(" · ")}
          </Text>
          {data.description ? <Text style={styles.body}>{data.description}</Text> : null}
          <Text style={styles.disclaimer}>
            Listed for educational purposes only. All rights belong to the respective artist.
          </Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: 280,
    borderRadius: radii.lg,
    backgroundColor: colors.studio,
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 30,
    color: colors.textPrimary,
  },
  artist: {
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
    color: colors.teal,
    marginTop: spacing.sm,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  body: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
    marginTop: spacing.lg,
  },
  disclaimer: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textTertiary,
    marginTop: spacing.xxl,
  },
});
