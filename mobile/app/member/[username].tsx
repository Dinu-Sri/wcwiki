import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { DetailHeader } from "@/components/DetailHeader";
import { EmptyState } from "@/components/EmptyState";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchMember } from "@/src/api/community";
import { asSlug } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function MemberProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const handle = asSlug(username);
  const { data, error, loading, reload } = useAsync(() => fetchMember(handle), [handle]);

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.profile}>
            {data.imageUrl ? (
              <Image source={data.imageUrl} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]} />
            )}
            <View style={styles.profileText}>
              <Text style={styles.name}>{data.name}</Text>
              <Text style={styles.handle}>@{data.username}</Text>
              {data.specializations.length > 0 ? (
                <Text style={styles.meta}>{data.specializations.join(" · ")}</Text>
              ) : null}
            </View>
          </View>
          {data.bio ? <Text style={styles.bio}>{data.bio}</Text> : null}
          <Text style={styles.stat}>{data.worksCount} {data.worksCount === 1 ? "work" : "works"}</Text>

          <Text style={styles.section}>Works</Text>
          {data.artworks.length === 0 ? (
            <EmptyState
              title="No public paintings yet"
              body="This member has not published a watercolor."
            />
          ) : (
            <View style={styles.list}>
              {data.artworks.map((artwork) => (
                <CommunityArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  onPress={() => router.push(route(`/community/${artwork.slug}`))}
                />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    marginTop: 6,
  },
  bio: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  stat: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.textTertiary,
    marginBottom: spacing.xxl,
  },
  section: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.lg,
  },
});
