import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { CommunityArtworkCard } from "@/components/cards/CommunityArtworkCard";
import { DetailHeader } from "@/components/DetailHeader";
import { EmptyState } from "@/components/EmptyState";
import { FollowButton } from "@/components/FollowButton";
import { MasonryList } from "@/components/MasonryList";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import {
  blockMember,
  fetchMember,
  fetchMemberFollowers,
  fetchMemberFollowing,
  reportMember,
  unblockMember,
} from "@/src/api/community";
import { asSlug } from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function MemberProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const handle = asSlug(username);
  const { data, error, loading, reload } = useAsync(() => fetchMember(handle), [handle]);
  const [followersCount, setFollowersCount] = useState(0);
  const [tab, setTab] = useState<"works" | "followers" | "following">("works");
  const people = useAsync(
    () =>
      tab === "followers"
        ? fetchMemberFollowers(handle)
        : tab === "following"
          ? fetchMemberFollowing(handle)
          : Promise.resolve([]),
    [handle, tab]
  );

  useEffect(() => {
    setFollowersCount(data?.followersCount ?? 0);
  }, [data?.followersCount]);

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
            <FollowButton
              username={data.username}
              youFollow={data.youFollow}
              isSelf={data.isSelf}
              onChange={(youFollow) =>
                setFollowersCount((count) => Math.max(0, count + (youFollow ? 1 : -1)))
              }
            />
            {!data.isSelf ? (
              <View style={{ gap: 8, marginTop: 8 }}>
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      data.youBlocked ? "Unblock this member?" : "Block this member?",
                      "Blocked members disappear from your Community feed.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: data.youBlocked ? "Unblock" : "Block",
                          style: data.youBlocked ? "default" : "destructive",
                          onPress: async () => {
                            try {
                              if (data.youBlocked) await unblockMember(data.username);
                              else await blockMember(data.username);
                              reload();
                            } catch {
                              Alert.alert("Could not update", "Try again in a moment.");
                            }
                          },
                        },
                      ]
                    )
                  }
                >
                  <Text style={styles.safety}>{data.youBlocked ? "Unblock" : "Block"}</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    Alert.alert("Report this member", undefined, [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Inappropriate",
                        onPress: () =>
                          reportMember(data.username, "inappropriate").then(() =>
                            Alert.alert("Reported", "Community staff will review this member.")
                          ),
                      },
                      {
                        text: "Harassment",
                        onPress: () =>
                          reportMember(data.username, "harassment").then(() =>
                            Alert.alert("Reported", "Community staff will review this member.")
                          ),
                      },
                    ])
                  }
                >
                  <Text style={styles.safety}>Report member</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
          {data.bio ? <Text style={styles.bio}>{data.bio}</Text> : null}
          <View style={styles.statRow}>
            <Pressable onPress={() => setTab("followers")}>
              <Text style={styles.stat}>
                {followersCount} {followersCount === 1 ? "follower" : "followers"}
              </Text>
            </Pressable>
            <Pressable onPress={() => setTab("following")}>
              <Text style={styles.stat}>
                {data.followingCount ?? 0} following
              </Text>
            </Pressable>
            <Pressable onPress={() => setTab("works")}>
              <Text style={styles.stat}>
                {data.worksCount} {data.worksCount === 1 ? "work" : "works"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.tabs}>
            {(["works", "followers", "following"] as const).map((item) => (
              <Pressable
                key={item}
                onPress={() => setTab(item)}
                style={[styles.tab, tab === item && styles.tabOn]}
              >
                <Text style={[styles.tabLabel, tab === item && styles.tabLabelOn]}>
                  {item === "works" ? "Works" : item === "followers" ? "Followers" : "Following"}
                </Text>
              </Pressable>
            ))}
          </View>

          {tab === "works" ? (
            data.artworks.length === 0 ? (
              <EmptyState
                title="No public paintings yet"
                body="This member has not published a watercolor."
              />
            ) : (
              <MasonryList
                items={data.artworks}
                keyExtractor={(artwork) => artwork.id}
                renderItem={(artwork) => (
                  <CommunityArtworkCard
                    artwork={artwork}
                    onPress={() => router.push(route(`/community/${artwork.slug}`))}
                  />
                )}
              />
            )
          ) : people.loading || people.error ? (
            <StatusBlock loading={people.loading} error={people.error} onRetry={people.reload} />
          ) : !people.data || people.data.length === 0 ? (
            <EmptyState
              title={tab === "followers" ? "No followers yet" : "Not following anyone yet"}
              body={
                tab === "followers"
                  ? "When someone follows this painter, they will appear here."
                  : "People this painter follows will appear here."
              }
            />
          ) : (
            <View style={styles.people}>
              {people.data.map((person) => (
                <View key={person.id} style={styles.person}>
                  <Pressable
                    onPress={() =>
                      person.username ? router.push(route(`/member/${person.username}`)) : undefined
                    }
                    style={styles.personMain}
                  >
                    {person.imageUrl ? (
                      <Image source={person.imageUrl} style={styles.personAvatar} contentFit="cover" />
                    ) : (
                      <View style={[styles.personAvatar, styles.avatarFallback]} />
                    )}
                    <View style={styles.personText}>
                      <Text style={styles.personName}>{person.name}</Text>
                      {person.username ? (
                        <Text style={styles.handle}>@{person.username}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <FollowButton
                    username={person.username}
                    youFollow={person.youFollow}
                    isSelf={person.isSelf}
                    compact
                  />
                </View>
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
    alignItems: "flex-start",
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
    minWidth: 0,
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
  safety: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.teal,
    textAlign: "right",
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
  statRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  stat: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.textTertiary,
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
  tabOn: {
    backgroundColor: colors.card,
  },
  tabLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textSecondary,
    textTransform: "capitalize",
  },
  tabLabelOn: {
    color: colors.textPrimary,
    fontFamily: fonts.sansSemibold,
  },
  people: {
    gap: spacing.md,
  },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  personMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minWidth: 0,
  },
  personAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.subtle,
  },
  personText: {
    flex: 1,
    minWidth: 0,
  },
  personName: {
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.textPrimary,
  },
});
