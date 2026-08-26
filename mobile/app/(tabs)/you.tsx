import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { ReferenceCard } from "@/components/cards/ReferenceCard";
import { Screen } from "@/components/Screen";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { fetchSavedReferences } from "@/src/api/auth";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, spacing } from "@/theme/tokens";

export default function YouScreen() {
  const { user, ready } = useAuth();

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>You</Text>
        <IconButton
          name="settings-outline"
          accessibilityLabel="Settings"
          onPress={() => router.push("/settings")}
        />
      </View>
      {!ready ? (
        <StatusBlock loading />
      ) : user ? (
        <SignedInSpace />
      ) : (
        <>
          <EmptyState
            title="Your watercolor space"
            body="Sign in with the same wcwiki.org account to save references and keep your studio private."
            actionLabel="Sign in"
            onAction={() => router.push(route("/auth/login"))}
          />
          <Text
            onPress={() => router.push(route("/auth/register"))}
            style={styles.create}
          >
            Create an account
          </Text>
        </>
      )}
    </Screen>
  );
}

function SignedInSpace() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => fetchSavedReferences(), [user?.id]);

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
        </View>
      </View>

      <Text style={styles.section}>Saved references</Text>
      {loading || error ? (
        <StatusBlock loading={loading} error={error} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="No saved references yet"
          body="Find something beautiful to paint."
          actionLabel="Explore references"
          onAction={() => router.push("/discover")}
        />
      ) : (
        <View style={styles.grid}>
          {pair(data).map((row, index) => (
            <View key={index} style={styles.gridRow}>
              {row.map((item) => (
                <ReferenceCard
                  key={item.id}
                  reference={item}
                  onPress={() => router.push(route(`/reference/${item.slug}`))}
                />
              ))}
              {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
            </View>
          ))}
        </View>
      )}
    </>
  );
}

function pair<T>(items: T[]) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return rows;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xxl,
    marginTop: spacing.sm,
  },
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 40,
    color: colors.textPrimary,
  },
  create: {
    marginTop: spacing.lg,
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
    textAlign: "center",
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginBottom: spacing.xxxl,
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
  section: {
    fontFamily: fonts.serifSemibold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: spacing.md,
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
