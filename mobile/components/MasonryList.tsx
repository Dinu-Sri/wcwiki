import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { spacing } from "@/theme/tokens";

export function MasonryList<T>({
  items,
  renderItem,
  keyExtractor,
}: {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
}) {
  const left = items.filter((_, index) => index % 2 === 0);
  const right = items.filter((_, index) => index % 2 === 1);
  return (
    <View style={styles.row}>
      <View style={styles.col}>
        {left.map((item, index) => (
          <View key={keyExtractor(item, index * 2)}>{renderItem(item, index * 2)}</View>
        ))}
      </View>
      <View style={styles.col}>
        {right.map((item, index) => (
          <View key={keyExtractor(item, index * 2 + 1)}>{renderItem(item, index * 2 + 1)}</View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start",
  },
  col: {
    flex: 1,
  },
});
