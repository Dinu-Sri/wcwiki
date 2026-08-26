import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BrandHeader } from "@/components/BrandHeader";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { LoadMore } from "@/components/LoadMore";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { usePagedList } from "@/hooks/usePagedList";
import { fetchCommunityPage } from "@/src/api/community";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

const FEEDS = ["Featured", "Following", "Recent"] as const;

export default function CommunityScreen() {
  const [feed, setFeed] = useState<(typeof FEEDS)[number]>("Recent");
  const tab = feed.toLowerCase() as "featured" | "following" | "recent";
  const { items, error, loading, loadingMore, hasMore, reload, loadMore } = usePagedList(
    (offset) => fetchCommunityPage({ tab, limit: 12, offset }),
    [tab]
  );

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

      {feed === "Following" ? (
        <EmptyState
          title="Following comes later"
          body="This feed will show artists you follow. It is not filled with fake accounts."
        />
      ) : loading || error ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title={feed === "Featured" ? "Nothing featured yet" : "Be the first to share"}
          body={
            feed === "Featured"
              ? "Featured paintings are chosen from published community work. Recent stays open in the meantime."
              : "Share a finished watercolor. Other artists will see it here — not encyclopedia catalog paintings."
          }
          actionLabel="Share a painting"
          onAction={() => router.push(route("/community/publish"))}
        />
      ) : (
        <>
          <View style={styles.list}>
            {items.map((artwork) => (
              <CommunityArtworkCard
                key={artwork.id}
                artwork={artwork}
                onPress={() => router.push(route(`/community/${artwork.slug}`))}
              />
            ))}
          </View>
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
  list: {
    gap: spacing.lg,
  },
});
