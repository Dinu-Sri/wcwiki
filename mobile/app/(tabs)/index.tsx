import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ApprovedBadge } from "@/components/ApprovedBadge";
import { BrandHeader } from "@/components/BrandHeader";
import { ArticleCard } from "@/components/cards/ArticleCard";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { IconButton } from "@/components/IconButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchHome } from "@/src/api/encyclopedia";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, radii, shadows, spacing } from "@/theme/tokens";

export default function HomeScreen() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => fetchHome(), []);
  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <Screen>
      <BrandHeader
        actions={
          <IconButton
            name="search-outline"
            accessibilityLabel="Search"
            onPress={() => router.push(route("/discover?focus=1"))}
          />
        }
      />

      <Text style={styles.greeting}>
        {firstName ? `Hello, ${firstName}` : "Welcome to wcWIKI"}
      </Text>
      <Text style={styles.prompt}>What will you paint today?</Text>

      {loading || error || !data ? (
        <StatusBlock
          loading={loading}
          error={error}
          emptyTitle={!loading && !error ? "Nothing here yet" : undefined}
          onRetry={reload}
        />
      ) : (
        <>
          {data.featuredReference ? (
            <View style={styles.featured}>
              <Pressable
                onPress={() => router.push(route(`/reference/${data.featuredReference!.slug}`))}
              >
                <Text style={styles.featuredKicker}>Reference for You</Text>
                {data.featuredReference.previewUrl || data.featuredReference.thumbnailUrl ? (
                  <Image
                    source={data.featuredReference.previewUrl || data.featuredReference.thumbnailUrl}
                    style={styles.featuredImage}
                    contentFit="cover"
                  />
                ) : null}
                <Text style={styles.featuredTitle}>{data.featuredReference.title}</Text>
                <Text style={styles.featuredMeta}>
                  {data.featuredReference.category || "Painting reference"}
                </Text>
                {data.featuredReference.approved ? <ApprovedBadge /> : null}
              </Pressable>
              <View style={styles.featuredCta}>
                <PrimaryButton
                  label="Study this Reference"
                  onPress={() => {
                    const featured = data.featuredReference!;
                    const uri = featured.fullImageUrl || featured.previewUrl;
                    if (!uri) return;
                    router.push(
                      route(
                        `/studio/workspace?uri=${encodeURIComponent(uri)}&title=${encodeURIComponent(featured.title)}&slug=${encodeURIComponent(featured.slug)}`
                      )
                    );
                  }}
                />
              </View>
            </View>
          ) : (
            <StatusBlock
              emptyTitle="Reference for You"
              emptyBody="Approved painting references will appear here."
            />
          )}

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Learn</Text>
            <Pressable onPress={() => router.push("/discover")}>
              <Text style={styles.link}>View all</Text>
            </Pressable>
          </View>
          <View style={styles.row}>
            {data.learn.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                compact
                onPress={() => router.push(route(`/article/${article.slug}`))}
              />
            ))}
          </View>

          {data.community && data.community.length > 0 ? (
            <>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>From the Community</Text>
                <Pressable onPress={() => router.push("/community")}>
                  <Text style={styles.link}>See all</Text>
                </Pressable>
              </View>
              <View style={styles.community}>
                {data.community.map((artwork) => (
                  <CommunityArtworkCard
                    key={artwork.id}
                    artwork={artwork}
                    compact
                    onPress={() => router.push(route(`/community/${artwork.slug}`))}
                  />
                ))}
              </View>
            </>
          ) : null}

          {data.artworks.length > 0 ? (
            <>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>From the Encyclopedia</Text>
              </View>
              <View style={styles.row}>
                {data.artworks.map((painting) => (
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
  greeting: {
    fontFamily: fonts.serifBold,
    fontSize: 34,
    lineHeight: 40,
    color: colors.textPrimary,
  },
  prompt: {
    fontFamily: fonts.serifItalic,
    fontSize: 20,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  featured: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  featuredKicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 13,
    color: colors.teal,
    marginBottom: spacing.md,
  },
  featuredImage: {
    width: "100%",
    height: 180,
    borderRadius: radii.md,
    backgroundColor: colors.subtle,
    marginBottom: spacing.md,
  },
  featuredTitle: {
    fontFamily: fonts.serifBold,
    fontSize: 24,
    color: colors.textPrimary,
  },
  featuredMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.sm,
  },
  featuredCta: {
    marginTop: spacing.lg,
    alignItems: "flex-end",
  },
  sectionHead: {
    marginTop: spacing.xxxl,
    marginBottom: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  sectionTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  link: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.teal,
  },
  row: {
    flexDirection: "row",
    gap: spacing.md,
  },
  community: {
    gap: spacing.md,
  },
});
