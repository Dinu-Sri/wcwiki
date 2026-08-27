import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BrandHeader } from "@/components/BrandHeader";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { LoadMore } from "@/components/LoadMore";
import { MasonryList } from "@/components/MasonryList";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { usePagedList } from "@/hooks/usePagedList";
import { appreciateArtwork, fetchCommunityPage, unappreciateArtwork } from "@/src/api/community";
import type { CommunityArtwork } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

const FEEDS = ["Featured", "Following", "Recent"] as const;

export default function CommunityScreen() {
  const { user } = useAuth();
  const [feed, setFeed] = useState<(typeof FEEDS)[number]>("Recent");
  const tab = feed.toLowerCase() as "featured" | "following" | "recent";
  const { items, error, loading, loadingMore, hasMore, reload, loadMore } = usePagedList(
    (offset) => fetchCommunityPage({ tab, limit: 12, offset }),
    [tab, user?.id]
  );
  const [votes, setVotes] = useState<Record<string, { appreciated: boolean; appreciateCount: number }>>(
    {}
  );

  function withVote(artwork: CommunityArtwork): CommunityArtwork {
    return votes[artwork.id] ? { ...artwork, ...votes[artwork.id] } : artwork;
  }

  async function vote(artwork: CommunityArtwork) {
    if (!user) {
      router.push(route("/auth/login"));
      return;
    }
    const current = withVote(artwork);
    try {
      const result = current.appreciated
        ? await unappreciateArtwork(artwork.slug)
        : await appreciateArtwork(artwork.slug);
      setVotes((map) => ({
        ...map,
        [artwork.id]: { appreciated: result.appreciated, appreciateCount: result.appreciateCount },
      }));
    } catch {
      // Keep previous vote if the request fails.
    }
  }

  return (
    <Screen>
      <BrandHeader
        actions={
          <IconButton
            name="add-outline"
            accessibilityLabel="Share a painting"
            onPress={() => router.push(route("/community/publish"))}
          />
        }
      />
      <Text style={styles.title}>Community</Text>
      <View style={styles.tabs}>
        {FEEDS.map((item) => {
          const selected = item === feed;
          return (
            <Pressable
              key={item}
              onPress={() => setFeed(item)}
              style={[styles.tab, selected && styles.tabSelected]}
            >
              <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {feed === "Following" && !user ? (
        <EmptyState
          title="Sign in to follow painters"
          body="Follow members whose watercolors you like. Their new work will appear here — never fake accounts."
          actionLabel="Sign in"
          onAction={() => router.push(route("/auth/login"))}
        />
      ) : loading || error ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title={
            feed === "Following"
              ? "You are not following anyone yet"
              : feed === "Featured"
                ? "Nothing featured yet"
                : "Be the first to share"
          }
          body={
            feed === "Following"
              ? "Open a painting, follow the artist, and their new work will land in this feed."
              : feed === "Featured"
                ? "Featured paintings are chosen from published community work. Recent stays open in the meantime."
                : "Share a finished watercolor. Other artists will see it here — not encyclopedia catalog paintings."
          }
          actionLabel={feed === "Following" ? "Browse recent paintings" : "Share a painting"}
          onAction={() =>
            feed === "Following"
              ? setFeed("Recent")
              : router.push(route("/community/publish"))
          }
        />
      ) : (
        <>
          <MasonryList
            items={items}
            keyExtractor={(artwork) => artwork.id}
            renderItem={(artwork) => (
              <CommunityArtworkCard
                artwork={withVote(artwork)}
                onPress={() => router.push(route(`/community/${artwork.slug}`))}
                onVote={() => vote(artwork)}
              />
            )}
          />
          <LoadMore visible={hasMore} loading={loadingMore} onPress={loadMore} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 40,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.subtle,
    borderRadius: 14,
    padding: 4,
    marginBottom: spacing.xl,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderRadius: 12,
  },
  tabSelected: {
    backgroundColor: colors.card,
  },
  tabLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  tabLabelSelected: {
    color: colors.textPrimary,
    fontFamily: fonts.sansSemibold,
  },
});
