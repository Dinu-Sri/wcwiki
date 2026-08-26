import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { FilterChip } from "@/components/FilterChip";
import { ReferenceCard } from "@/components/cards/ReferenceCard";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchSavedReferences } from "@/src/api/auth";
import { fetchReferences } from "@/src/api/encyclopedia";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import type { Reference } from "@/src/api/types";
import { colors, fonts, spacing } from "@/theme/tokens";

type Source = "Browse" | "Saved";

export default function StudioPicker() {
  const { user } = useAuth();
  const [source, setSource] = useState<Source>("Browse");
  const { data, error, loading, reload } = useAsync(
    () => (source === "Saved" && user ? fetchSavedReferences() : fetchReferences({ limit: 30 })),
    [source, user?.id]
  );

  function open(reference: Reference) {
    const uri = reference.fullImageUrl || reference.previewUrl;
    if (!uri) return;
    router.push(
      route(
        `/studio/workspace?uri=${encodeURIComponent(uri)}&title=${encodeURIComponent(reference.title)}&slug=${encodeURIComponent(reference.slug)}`
      )
    );
  }

  const list = data ?? [];

  return (
    <Screen>
      <DetailHeader />
      <Text style={styles.title}>Choose reference</Text>
      <View style={styles.chips}>
        {(["Browse", "Saved"] as const).map((item) => (
          <FilterChip
            key={item}
            label={item}
            selected={source === item}
            onPress={() => setSource(item)}
          />
        ))}
      </View>
      {source === "Saved" && !user ? (
        <StatusBlock
          emptyTitle="Sign in to see saved references"
          emptyBody="You can still browse approved references without an account."
        />
      ) : loading || error ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <StatusBlock emptyTitle="No references" emptyBody="Approved painting references will appear here." />
      ) : (
        <View style={styles.grid}>
          {pair(list).map((row, index) => (
            <View key={index} style={styles.gridRow}>
              {row.map((item) => (
                <ReferenceCard key={item.id} reference={item} onPress={() => open(item)} />
              ))}
              {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

function pair<T>(items: T[]) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return rows;
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  chips: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  grid: {
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  gridSpacer: {
    flex: 1,
  },
});
