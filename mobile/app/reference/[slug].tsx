import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ApprovedBadge } from "@/components/ApprovedBadge";
import { DetailHeader } from "@/components/DetailHeader";
import { EmptyState } from "@/components/EmptyState";
import { FollowButton } from "@/components/FollowButton";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { saveReference, unsaveReference } from "@/src/api/auth";
import { appreciateArtwork, fetchReferencePaintings, unappreciateArtwork } from "@/src/api/community";
import { asSlug, fetchReference } from "@/src/api/encyclopedia";
import type { CommunityArtwork } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function ReferenceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { user } = useAuth();
  const handle = asSlug(slug);
  const { data, error, loading, reload } = useAsync(
    () => fetchReference(handle),
    [handle, user?.id]
  );
  const submissions = useAsync(() => fetchReferencePaintings(handle), [handle, user?.id]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paintings, setPaintings] = useState<CommunityArtwork[]>([]);

  useEffect(() => {
    setSaved(Boolean(data?.saved));
  }, [data?.saved]);

  useEffect(() => {
    const rows = submissions.data?.paintings ?? [];
    setPaintings(
      [...rows].sort((a, b) => b.appreciateCount - a.appreciateCount || b.publishedAt.localeCompare(a.publishedAt))
    );
  }, [submissions.data]);

  async function toggleSave() {
    if (!user) {
      router.push(route("/auth/login"));
      return;
    }
    setSaving(true);
    try {
      const result = saved
        ? await unsaveReference(asSlug(slug))
        : await saveReference(asSlug(slug));
      setSaved(result.saved);
    } finally {
      setSaving(false);
    }
  }

  function goPublish() {
    if (!user) {
      router.push(route("/auth/login"));
      return;
    }
    router.push(route(`/community/publish?reference=${encodeURIComponent(handle)}`));
  }

  async function vote(artwork: CommunityArtwork) {
    if (!user) {
      router.push(route("/auth/login"));
      return;
    }
    try {
      const result = artwork.appreciated
        ? await unappreciateArtwork(artwork.slug)
        : await appreciateArtwork(artwork.slug);
      setPaintings((current) =>
        [...current]
          .map((item) =>
            item.id === artwork.id
              ? { ...item, appreciated: result.appreciated, appreciateCount: result.appreciateCount }
              : item
          )
          .sort((a, b) => b.appreciateCount - a.appreciateCount || b.publishedAt.localeCompare(a.publishedAt))
      );
    } catch {
      // Keep the previous ranking if the vote fails.
    }
  }

  const [featured, ...rest] = paintings;

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          {data.previewUrl || data.fullImageUrl ? (
            <Image
              source={data.fullImageUrl || data.previewUrl}
              style={styles.hero}
              contentFit="cover"
            />
          ) : null}
          <Text style={styles.title}>{data.title}</Text>
          {data.approved ? (
            <View style={styles.badge}>
              <ApprovedBadge />
            </View>
          ) : null}
          <Text style={styles.meta}>
            {[data.category, data.city, data.country].filter(Boolean).join(" · ")}
          </Text>
          {data.description ? <Text style={styles.body}>{data.description}</Text> : null}

          <View style={styles.save}>
            <PrimaryButton
              label="Study this Reference"
              onPress={() => {
                const uri = data.fullImageUrl || data.previewUrl;
                if (!uri) return;
                router.push(
                  route(
                    `/studio/workspace?uri=${encodeURIComponent(uri)}&title=${encodeURIComponent(data.title)}&slug=${encodeURIComponent(data.slug)}`
                  )
                );
              }}
            />
          </View>
          <View style={styles.save}>
            <PrimaryButton
              label={
                !user
                  ? "Sign in to save"
                  : saving
                    ? "Saving…"
                    : saved
                      ? "Saved"
                      : "Save reference"
              }
              variant="secondary"
              onPress={toggleSave}
            />
          </View>

          <View style={styles.cta}>
            <Text style={styles.ctaKicker}>I painted this</Text>
            <Text style={styles.ctaTitle}>Share your watercolor of this photo</Text>
            <Text style={styles.ctaBody}>
              Upload the finished painting. We resize it, keep it with this reference, and community
              votes put the strongest study on top.
            </Text>
            <PrimaryButton label="Share your painting of this" onPress={goPublish} />
          </View>

          <Text style={styles.section}>Community paintings</Text>
          <Text style={styles.sectionLead}>
            Ranked by votes · {paintings.length} {paintings.length === 1 ? "submission" : "submissions"}
          </Text>

          {submissions.loading && paintings.length === 0 ? (
            <StatusBlock loading />
          ) : paintings.length === 0 ? (
            <EmptyState
              title="No paintings yet"
              body="Be the first to upload a watercolor painted from this photo."
              actionLabel="I painted this"
              onAction={goPublish}
            />
          ) : (
            <View style={styles.list}>
              {featured ? (
                <SubmissionCard
                  artwork={featured}
                  badge="Top voted"
                  onOpen={() => router.push(route(`/community/${featured.slug}`))}
                  onVote={() => vote(featured)}
                />
              ) : null}
              {rest.map((artwork, index) => (
                <SubmissionCard
                  key={artwork.id}
                  artwork={artwork}
                  badge={`#${index + 2}`}
                  onOpen={() => router.push(route(`/community/${artwork.slug}`))}
                  onVote={() => vote(artwork)}
                />
              ))}
            </View>
          )}

          <View style={styles.permission}>
            <Text style={styles.permissionKicker}>Painting permission</Text>
            <Text style={styles.permissionTitle}>
              {data.license.paintingPermission ? "Approved to paint from" : "See license"}
            </Text>
            <Text style={styles.permissionBody}>
              {data.license.label}
              {data.license.attributionRequired && data.license.attributionText
                ? ` · ${data.license.attributionText}`
                : ""}
            </Text>
          </View>
        </>
      )}
    </Screen>
  );
}

function SubmissionCard({
  artwork,
  badge,
  onOpen,
  onVote,
}: {
  artwork: CommunityArtwork;
  badge: string;
  onOpen: () => void;
  onVote: () => void;
}) {
  const image = artwork.imageUrl || artwork.thumbnailUrl;
  return (
    <View style={styles.card}>
      <Pressable onPress={onOpen}>
        {image ? (
          <Image source={image} style={styles.cardImage} contentFit="cover" />
        ) : (
          <View style={[styles.cardImage, styles.placeholder]} />
        )}
        <View style={[styles.badgePill, badge === "Top voted" ? styles.badgeGold : styles.badgeMuted]}>
          <Text style={[styles.badgePillLabel, badge !== "Top voted" && styles.badgeMutedLabel]}>
            {badge}
          </Text>
        </View>
      </Pressable>
      <View style={styles.cardBody}>
        <Pressable onPress={onOpen}>
          <Text style={styles.cardTitle}>{artwork.title}</Text>
        </Pressable>
        <View style={styles.authorRow}>
          <Pressable
            onPress={() =>
              artwork.author.username
                ? router.push(route(`/member/${artwork.author.username}`))
                : undefined
            }
            style={styles.author}
          >
            {artwork.author.imageUrl ? (
              <Image source={artwork.author.imageUrl} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]} />
            )}
            <View style={styles.authorText}>
              <Text style={styles.authorName} numberOfLines={1}>
                {artwork.author.name}
              </Text>
              {artwork.author.username ? (
                <Text style={styles.handle} numberOfLines={1}>
                  @{artwork.author.username}
                </Text>
              ) : null}
            </View>
          </Pressable>
          <FollowButton
            username={artwork.author.username}
            youFollow={artwork.author.youFollow}
            isSelf={artwork.author.isSelf}
            compact
          />
        </View>
        <Pressable onPress={onVote} style={styles.vote}>
          <Ionicons
            name={artwork.appreciated ? "heart" : "heart-outline"}
            size={18}
            color={artwork.appreciated ? colors.gold : colors.teal}
          />
          <Text style={styles.voteLabel}>
            Vote{artwork.appreciateCount ? ` · ${artwork.appreciateCount}` : ""}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: 280,
    borderRadius: radii.lg,
    backgroundColor: colors.subtle,
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
  },
  badge: {
    marginTop: spacing.sm,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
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
  save: {
    marginTop: spacing.xl,
  },
  cta: {
    marginTop: spacing.xxxl,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    overflow: "hidden",
  },
  ctaKicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.gold,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  ctaTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  ctaBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  section: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: spacing.xxxl,
  },
  sectionLead: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  list: {
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: 200,
    backgroundColor: colors.subtle,
  },
  placeholder: {
    backgroundColor: colors.tealSoft,
  },
  badgePill: {
    position: "absolute",
    left: spacing.md,
    top: spacing.md,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  badgeGold: {
    backgroundColor: colors.gold,
  },
  badgeMuted: {
    backgroundColor: "rgba(32, 32, 30, 0.72)",
  },
  badgePillLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    color: colors.textOnTeal,
    textTransform: "uppercase",
  },
  badgeMutedLabel: {
    color: "#FFFFFF",
  },
  cardBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 20,
    color: colors.textPrimary,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  author: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minWidth: 0,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.subtle,
  },
  avatarFallback: {
    backgroundColor: colors.tealSoft,
  },
  authorText: {
    flex: 1,
  },
  authorName: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  handle: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  vote: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    alignSelf: "flex-start",
  },
  voteLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    color: colors.teal,
  },
  permission: {
    marginTop: spacing.xxxl,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  permissionKicker: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.gold,
    textTransform: "uppercase",
  },
  permissionTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 20,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  permissionBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
