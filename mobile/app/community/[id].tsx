import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { FollowButton } from "@/components/FollowButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import {
  appreciateArtwork,
  fetchCommunityArtwork,
  reportCommunityArtwork,
  saveCommunityArtwork,
  unappreciateArtwork,
  unsaveCommunityArtwork,
} from "@/src/api/community";
import { asSlug } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function CommunityArtworkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const slug = asSlug(id);
  const { data, error, loading, reload } = useAsync(() => fetchCommunityArtwork(slug), [slug]);
  const [appreciated, setAppreciated] = useState(false);
  const [saved, setSaved] = useState(false);
  const [appreciateCount, setAppreciateCount] = useState(0);

  useEffect(() => {
    if (!data) return;
    setAppreciated(Boolean(data.appreciated));
    setSaved(Boolean(data.saved));
    setAppreciateCount(data.appreciateCount);
  }, [data]);

  async function toggleAppreciate() {
    try {
      const result = appreciated
        ? await unappreciateArtwork(slug)
        : await appreciateArtwork(slug);
      setAppreciated(result.appreciated);
      setAppreciateCount(result.appreciateCount);
    } catch {
      Alert.alert("Could not update", "Try again in a moment.");
    }
  }

  async function toggleSave() {
    try {
      const result = saved ? await unsaveCommunityArtwork(slug) : await saveCommunityArtwork(slug);
      setSaved(result.saved);
    } catch {
      Alert.alert("Could not update", "Try again in a moment.");
    }
  }

  function onReport() {
    Alert.alert("Report this painting", "Tell us why it should be reviewed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Not watercolor",
        onPress: () => reportCommunityArtwork(slug, "not-watercolor").catch(() => null),
      },
      {
        text: "Inappropriate",
        onPress: () => reportCommunityArtwork(slug, "inappropriate").catch(() => null),
      },
      {
        text: "Copyright",
        onPress: () => reportCommunityArtwork(slug, "copyright").catch(() => null),
      },
    ]);
  }

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader
        actions={
          <Pressable onPress={onReport} hitSlop={10} accessibilityLabel="More">
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.textPrimary} />
          </Pressable>
        }
      />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.authorRow}>
            <Pressable
              onPress={() =>
                data.author.username
                  ? router.push(route(`/member/${data.author.username}`))
                  : undefined
              }
              style={styles.author}
            >
              {data.author.imageUrl ? (
                <Image source={data.author.imageUrl} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]} />
              )}
              <View>
                <Text style={styles.authorName}>{data.author.name}</Text>
                {data.author.username ? (
                  <Text style={styles.handle}>@{data.author.username}</Text>
                ) : null}
              </View>
            </Pressable>
            <FollowButton
              username={data.author.username}
              youFollow={data.author.youFollow}
              isSelf={data.author.isSelf}
            />
          </View>

          {data.imageUrl ? (
            <Image source={data.imageUrl} style={styles.hero} contentFit="cover" />
          ) : null}

          <Text style={styles.title}>{data.title}</Text>
          {data.note ? <Text style={styles.note}>{data.note}</Text> : null}

          {data.reference ? (
            <Pressable
              onPress={() => router.push(route(`/reference/${data.reference!.slug}`))}
              style={styles.ref}
            >
              <Text style={styles.refLabel}>Painting reference</Text>
              <Text style={styles.refTitle}>{data.reference.title}</Text>
            </Pressable>
          ) : null}

          <View style={styles.actions}>
            <Pressable onPress={toggleAppreciate} style={styles.action}>
              <Ionicons
                name={appreciated ? "heart" : "heart-outline"}
                size={22}
                color={appreciated ? colors.gold : colors.teal}
              />
              <Text style={styles.actionLabel}>
                Appreciate{appreciateCount ? ` · ${appreciateCount}` : ""}
              </Text>
            </Pressable>
            <Pressable onPress={toggleSave} style={styles.action}>
              <Ionicons
                name={saved ? "bookmark" : "bookmark-outline"}
                size={22}
                color={colors.teal}
              />
              <Text style={styles.actionLabel}>{saved ? "Saved" : "Save"}</Text>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  author: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minWidth: 0,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.subtle,
  },
  avatarFallback: {
    backgroundColor: colors.tealSoft,
  },
  authorName: {
    fontFamily: fonts.serifSemibold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  handle: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  hero: {
    width: "100%",
    height: 280,
    borderRadius: radii.lg,
    backgroundColor: colors.subtle,
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  note: {
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  ref: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  refLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.teal,
    marginBottom: 4,
  },
  refTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  actionLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
  },
});
