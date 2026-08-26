import { StyleSheet, View } from "react-native";
import { EmptyState } from "@/components/EmptyState";
import { colors, fonts, spacing } from "@/theme/tokens";

type Props = {
  loading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyBody?: string;
  onRetry?: () => void;
};

export function StatusBlock({ loading, error, emptyTitle, emptyBody, onRetry }: Props) {
  if (loading) {
    return (
      <View style={styles.loading}>
        <View style={styles.barWide} />
        <View style={styles.bar} />
        <View style={styles.tile} />
      </View>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="We couldn't load this"
        body={error}
        actionLabel={onRetry ? "Try again" : undefined}
        onAction={onRetry}
      />
    );
  }

  if (emptyTitle) {
    return <EmptyState title={emptyTitle} body={emptyBody || ""} />;
  }

  return null;
}

const styles = StyleSheet.create({
  loading: {
    gap: spacing.md,
  },
  barWide: {
    height: 28,
    width: "70%",
    borderRadius: 8,
    backgroundColor: colors.subtle,
  },
  bar: {
    height: 16,
    width: "50%",
    borderRadius: 8,
    backgroundColor: colors.subtle,
  },
  tile: {
    height: 180,
    borderRadius: 16,
    backgroundColor: colors.subtle,
  },
});
