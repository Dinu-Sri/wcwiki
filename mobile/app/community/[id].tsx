import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { FollowButton } from "@/components/FollowButton";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import {
  appreciateArtwork,
  deleteArtwork,
  fetchComments,
  fetchCommunityArtwork,
  postComment,
  reportCommunityArtwork,
  reportComment,
  reportMember,
  blockMember,
  saveCommunityArtwork,
  unappreciateArtwork,
  unsaveCommunityArtwork,
} from "@/src/api/community";
import { asSlug } from "@/src/api/encyclopedia";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import type { CommunityComment } from "@/src/api/types";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function CommunityArtworkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const slug = asSlug(id);
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => fetchCommunityArtwork(slug), [slug]);
  const comments = useAsync(() => fetchComments(slug), [slug]);
  const [appreciated, setAppreciated] = useState(false);
  const [saved, setSaved] = useState(false);
  const [appreciateCount, setAppreciateCount] = useState(0);
  const [draft, setDraft] = useState("");
  const [thread, setThread] = useState<CommunityComment[]>([]);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    setThread(comments.data ?? []);
  }, [comments.data]);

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
    Alert.alert("Safety", "Report this painting, report the painter, or block them.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Report painting",
        onPress: () =>
          Alert.alert("Why?", undefined, [
            { text: "Cancel", style: "cancel" },
            { text: "Inappropriate", onPress: () => reportCommunityArtwork(slug, "inappropriate").catch(() => null) },
            { text: "Harassment", onPress: () => reportCommunityArtwork(slug, "harassment").catch(() => null) },
            { text: "Copyright", onPress: () => reportCommunityArtwork(slug, "copyright").catch(() => null) },
          ]),
      },
      data?.author.username && !data.author.isSelf
        ? {
            text: "Report member",
            onPress: () =>
              reportMember(data.author.username!, "inappropriate")
                .then(() => Alert.alert("Reported", "Community staff will review this member."))
                .catch(() => null),
          }
        : { text: "Cancel", style: "cancel" },
      data?.author.username && !data.author.isSelf
        ? {
            text: "Block member",
            style: "destructive",
            onPress: () =>
              blockMember(data.author.username!)
                .then(() => {
                  Alert.alert("Blocked", "You will not see this member’s posts.");
                  router.replace(route("/community"));
                })
                .catch(() => null),
          }
        : { text: "Cancel", style: "cancel" },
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
            <Image source={data.imageUrl} style={styles.hero} contentFit="contain" />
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
            {data.author.isSelf ? (
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "Delete this painting?",
                    "It will leave Community and any reference page it is attached to.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: async () => {
                          try {
                            await deleteArtwork(slug);
                            router.replace(route("/community"));
                          } catch {
                            Alert.alert("Could not delete", "Try again in a moment.");
                          }
                        },
                      },
                    ]
                  )
                }
                style={styles.action}
              >
                <Ionicons name="trash-outline" size={22} color={colors.error} />
                <Text style={[styles.actionLabel, { color: colors.error }]}>Delete</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.commentTitle}>Comments</Text>
          {thread.length === 0 ? (
            <Text style={styles.commentEmpty}>Be the first to leave a note about this painting.</Text>
          ) : (
            thread.map((comment) => (
              <View key={comment.id} style={styles.comment}>
                <Text style={styles.commentAuthor}>{comment.author.name}</Text>
                <Text style={styles.commentBody}>{comment.body}</Text>
                {user && comment.author.id !== user.id ? (
                  <Pressable
                    onPress={() =>
                      Alert.alert("Report this comment?", undefined, [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Report",
                          onPress: () =>
                            reportComment(slug, comment.id, "inappropriate")
                              .then(() =>
                                Alert.alert("Reported", "Community staff will review this comment.")
                              )
                              .catch(() => null),
                        },
                      ])
                    }
                  >
                    <Text style={styles.commentReport}>Report</Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={user ? "Write a comment…" : "Sign in to comment"}
            placeholderTextColor={colors.textTertiary}
            multiline
            style={styles.commentInput}
          />
          <Pressable
            onPress={async () => {
              if (!user) {
                router.push(route("/auth/login"));
                return;
              }
              if (!draft.trim() || posting) return;
              setPosting(true);
              try {
                const created = await postComment(slug, draft.trim());
                setThread((current) => [...current, created]);
                setDraft("");
              } catch {
                Alert.alert("Could not post", "Try again in a moment.");
              } finally {
                setPosting(false);
              }
            }}
            style={styles.commentPost}
          >
            <Text style={styles.commentPostLabel}>{posting ? "Posting…" : "Post comment"}</Text>
          </Pressable>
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
    minHeight: 220,
    maxHeight: 420,
    borderRadius: radii.lg,
    backgroundColor: colors.subtle,
    marginBottom: spacing.lg,
  },
  commentTitle: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
  },
  commentEmpty: {
    fontFamily: fonts.sansRegular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  comment: {
    marginBottom: spacing.md,
  },
  commentAuthor: {
    fontFamily: fonts.sansSemibold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  commentBody: {
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 2,
  },
  commentReport: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.teal,
    marginTop: 4,
  },
  commentInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.card,
    textAlignVertical: "top",
    marginTop: spacing.md,
  },
  commentPost: {
    marginTop: spacing.md,
    alignSelf: "flex-start",
    backgroundColor: colors.teal,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  commentPostLabel: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
    color: colors.textOnTeal,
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
