import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { followMember, unfollowMember } from "@/src/api/community";
import { useAuth } from "@/src/auth/AuthProvider";
import { route } from "@/src/navigation";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  username: string | null | undefined;
  youFollow?: boolean;
  isSelf?: boolean;
  compact?: boolean;
  onChange?: (youFollow: boolean) => void;
};

export function FollowButton({ username, youFollow = false, isSelf = false, compact, onChange }: Props) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(youFollow);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFollowing(youFollow);
  }, [youFollow]);

  if (!username || isSelf) return null;
  const handle = username;

  async function toggle() {
    if (!user) {
      router.push(route("/auth/login"));
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const result = following ? await unfollowMember(handle) : await followMember(handle);
      setFollowing(result.youFollow);
      onChange?.(result.youFollow);
    } catch {
      // Keep the previous state; the caller can retry.
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      onPress={toggle}
      disabled={busy}
      style={[
        styles.base,
        compact && styles.compact,
        following ? styles.outline : styles.solid,
        busy && styles.busy,
      ]}
    >
      <Text style={[styles.label, compact && styles.labelCompact, following ? styles.labelOutline : styles.labelSolid]}>
        {following ? "Following" : "Follow"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  compact: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  solid: {
    backgroundColor: colors.teal,
  },
  outline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.border,
  },
  busy: {
    opacity: 0.7,
  },
  label: {
    fontFamily: fonts.sansSemibold,
    fontSize: 14,
  },
  labelCompact: {
    fontSize: 12,
  },
  labelSolid: {
    color: colors.textOnTeal,
  },
  labelOutline: {
    color: colors.textPrimary,
  },
});
