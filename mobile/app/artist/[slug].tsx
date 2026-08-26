import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { DetailHeader } from "@/components/DetailHeader";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { asSlug, fetchArtist } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function ArtistDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data, error, loading, reload } = useAsync(() => fetchArtist(asSlug(slug)), [slug]);
  const life =
    data?.birthYear && data?.deathYear
      ? `${data.birthYear}–${data.deathYear}`
      : data?.birthYear
        ? `b. ${data.birthYear}`
        : "";

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.hero}>
            {data.imageUrl ? (
              <Image source={data.imageUrl} style={styles.portrait} contentFit="cover" />
            ) : (
              <View style={[styles.portrait, styles.placeholder]} />
            )}
            <View style={styles.heroText}>
              <Text style={styles.name}>{data.name}</Text>
              <Text style={styles.meta}>
                {[data.nationality, life].filter(Boolean).join(" · ")}
              </Text>
            </View>
          </View>
          {data.bio ? <Text style={styles.bio}>{data.bio}</Text> : null}
          {data.paintings && data.paintings.length > 0 ? (
            <>
              <Text style={styles.section}>Selected artworks</Text>
              <View style={styles.grid}>
                {data.paintings.map((painting) => (
                  <ArtworkCard
                    key={painting.id}
                    painting={painting}
                    onPress={() => router.push(route(`/painting/${painting.slug}`))}
                  />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    gap: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  portrait: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.subtle,
  },
  placeholder: {
    backgroundColor: colors.tealSoft,
  },
  heroText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.serifBold,
    fontSize: 28,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 4,
  },
  bio: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  section: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: spacing.xxxl,
    marginBottom: spacing.md,
  },
  grid: {
    gap: spacing.md,
  },
});
