import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ApprovedBadge } from "@/components/ApprovedBadge";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { DetailHeader } from "@/components/DetailHeader";
import { EmptyState } from "@/components/EmptyState";
import { MasonryList } from "@/components/MasonryList";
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
            <MasonryList
              items={paintings}
              keyExtractor={(artwork) => artwork.id}
              renderItem={(artwork, index) => (
                <CommunityArtworkCard
                  artwork={artwork}
                  rank={index + 1}
                  onPress={() => router.push(route(`/community/${artwork.slug}`))}
                  onVote={() => vote(artwork)}
                />
              )}
            />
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
