import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DetailHeader } from "@/components/DetailHeader";
import { EmptyState } from "@/components/EmptyState";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchNotifications, markNotificationsRead } from "@/src/api/community";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

export default function NotificationsScreen() {
  const { data, error, loading, reload } = useAsync(() => fetchNotifications(), []);

  useEffect(() => {
    if (data && data.some((item) => !item.read)) {
      markNotificationsRead().catch(() => null);
    }
  }, [data]);

  return (
    <Screen edges={["top", "bottom"]}>
      <DetailHeader />
      <Text style={styles.title}>Notifications</Text>
      {loading || error || !data ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState
          title="Nothing yet"
          body="When someone follows you, comments, or publishes after you follow them, it shows up here."
        />
      ) : (
        <View style={styles.list}>
          {data.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                if (!item.link) return;
                const path = item.link.startsWith("/") ? item.link : `/${item.link}`;
                if (path.startsWith("/community/")) {
                  router.push(route(`/community/${path.replace("/community/", "")}`));
                } else if (path.startsWith("/members/")) {
                  router.push(route(`/member/${path.replace("/members/", "")}`));
                } else if (path.startsWith("/painting-references/")) {
                  router.push(route(`/reference/${path.replace("/painting-references/", "")}`));
                }
              }}
              style={[styles.row, !item.read && styles.unread]}
            >
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{new Date(item.createdAt).toLocaleString()}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  unread: {
    borderColor: colors.teal,
    backgroundColor: colors.tealSoft,
  },
  message: {
    fontFamily: fonts.sansMedium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  time: {
    fontFamily: fonts.sansRegular,
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 4,
  },
});
