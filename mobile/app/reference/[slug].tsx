import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ApprovedBadge } from "@/components/ApprovedBadge";
import { DetailHeader } from "@/components/DetailHeader";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { saveReference, unsaveReference } from "@/src/api/auth";
import { asSlug, fetchReference } from "@/src/api/encyclopedia";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function ReferenceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(
    () => fetchReference(asSlug(slug)),
    [slug, user?.id]
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSaved(Boolean(data?.saved));
  }, [data?.saved]);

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
