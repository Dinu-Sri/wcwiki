import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchSavedReferences } from "@/src/api/auth";
import { fetchMyArtworks } from "@/src/api/community";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { listProjects, listStudies } from "@/src/studio/storage";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function YouScreen() {
  const { user, ready } = useAuth();
  const [projectCount, setProjectCount] = useState(0);
  const [studyCount, setStudyCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      listProjects()
        .then((rows) => setProjectCount(rows.length))
        .catch(() => setProjectCount(0));
      listStudies()
        .then((rows) => setStudyCount(rows.length))
        .catch(() => setStudyCount(0));
    }, [user?.id])
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>You</Text>
        <View style={styles.headerActions}>
          <IconButton
            name="notifications-outline"
            accessibilityLabel="Notifications"
            onPress={() => router.push("/notifications")}
          />
          <IconButton
            name="settings-outline"
            accessibilityLabel="Settings"
            onPress={() => router.push("/settings")}
          />
        </View>
      </View>
      {!ready || !user ? (
        <StatusBlock loading={!ready} />
      ) : (
        <SignedInSpace
          projectCount={projectCount}
          studyCount={studyCount}
        />
      )}
    </Screen>
  );
}

function SignedInSpace({
  projectCount,
  studyCount,
}: {
  projectCount: number;
  studyCount: number;
}) {
  const { user } = useAuth();
  const artworks = useAsync(() => fetchMyArtworks(), [user?.id]);
  const saves = useAsync(() => fetchSavedReferences(), [user?.id]);

  return (
    <>
      <View style={styles.profile}>
        {user?.imageUrl ? (
          <Image source={user.imageUrl} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]} />
        )}
        <View style={styles.profileText}>
          <Text style={styles.name}>{user?.name || "wcWIKI member"}</Text>
          <Text style={styles.handle}>
            {user?.username ? `@${user.username}` : user?.email}
          </Text>
          {user?.specializations?.length ? (
            <Text style={styles.meta}>{user.specializations.join(" · ")}</Text>
          ) : null}
          <Pressable onPress={() => router.push(route("/profile/edit"))} style={styles.edit}>
            <Text style={styles.editLabel}>Edit profile</Text>
          </Pressable>
        </View>
      </View>
      {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

      <View style={styles.stats}>
        <Stat value={artworks.data?.length ?? 0} label="Works" />
        <Stat value={projectCount} label="Projects" />
        <Stat value={saves.data?.length ?? 0} label="Saved" />
      </View>

      <Text style={styles.section}>Works</Text>
      {artworks.loading || artworks.error ? (
        <StatusBlock loading={artworks.loading} error={artworks.error} onRetry={artworks.reload} />
      ) : !artworks.data || artworks.data.length === 0 ? (
        <EmptyState
          title="No published paintings yet"
          body="Share a finished watercolor with the community. Studio studies stay private until you publish."
          actionLabel="Share a painting"
          onAction={() => router.push(route("/community/publish"))}
        />
      ) : (
        <View style={styles.list}>
          {artworks.data.map((artwork) => (
            <CommunityArtworkCard
              key={artwork.id}
              artwork={artwork}
              onPress={() => router.push(route(`/community/${artwork.slug}`))}
            />
          ))}
        </View>
      )}

      <Text style={styles.section}>Your watercolor space</Text>
      <SpaceRow
        title="Painting projects"
        meta={
          projectCount
            ? `${projectCount} on this device`
            : "Track in-progress work privately"
        }
        onPress={() => router.push(route("/studio/projects"))}
      />
      <SpaceRow
        title="Saved references"
        meta={
          saves.data?.length
            ? `${saves.data.length} saved`
            : "Approved painting references you keep"
        }
        onPress={() => router.push("/discover")}
      />
      <SpaceRow
        title="Studies"
        meta={studyCount ? `${studyCount} on this device` : "Value studies stay on this phone"}
        onPress={() => router.push("/studio")}
      />

      <Text style={styles.section}>Contribute</Text>
      <SpaceRow
        title="Share a painting"
        meta="Publish a finished watercolor to Community"
        onPress={() => router.push(route("/community/publish"))}
      />
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SpaceRow({
  title,
  meta,
  onPress,
}: {
  title: string;
  meta: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowMeta}>{meta}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xxl,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 40,
    color: colors.textPrimary,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.subtle,
  },
  avatarFallback: {
    backgroundColor: colors.tealSoft,
  },
  profileText: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.serifSemibold,
    fontSize: 24,
    color: colors.textPrimary,
  },
  handle: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  meta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.teal,
    marginTop: 4,
  },
  edit: {
    alignSelf: "flex-start",
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.teal,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  editLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 13,
    color: colors.teal,
  },
  bio: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  stats: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    marginBottom: spacing.xxxl,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.lg,
  },
  statValue: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  statLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  section: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  list: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fonts.sansSemibold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  rowMeta: {
    fontFamily: fonts.sansRegular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  chevron: {
    fontSize: 22,
    color: colors.textTertiary,
    marginLeft: spacing.md,
  },
});
