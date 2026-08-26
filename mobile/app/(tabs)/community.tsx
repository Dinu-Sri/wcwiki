import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BrandHeader } from "@/components/BrandHeader";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { EmptyState } from "@/components/EmptyState";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchPaintings } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

const FEEDS = ["Featured", "Following", "Recent"] as const;

export default function CommunityScreen() {
  const [feed, setFeed] = useState<(typeof FEEDS)[number]>("Featured");
  const { data, error, loading, reload } = useAsync(() => fetchPaintings({ limit: 12 }), []);

  return (
    <Screen>
      <BrandHeader />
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
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="Encyclopedia artworks"
          body="Catalog paintings from wcwiki.org will appear here until community publishing ships."
          actionLabel="Explore Discover"
          onAction={() => router.push("/discover")}
        />
      ) : (
        <>
          <Text style={styles.note}>
            Featured catalog artworks from the encyclopedia. Artist publishing comes next.
          </Text>
          <View style={styles.list}>
            {data.map((painting) => (
              <ArtworkCard
                key={painting.id}
                painting={painting}
                onPress={() => router.push(route(`/painting/${painting.slug}`))}
              />
            ))}
          </View>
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
  note: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  list: {
    gap: spacing.md,
  },
});
