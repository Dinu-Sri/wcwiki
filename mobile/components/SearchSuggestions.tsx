import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing } from "@/theme/tokens";

export type Suggestion = { text: string; count?: number };

type Props = {
  items: Suggestion[];
  trending?: boolean;
  typedQuery?: string;
  onSelect: (text: string) => void;
};

export function SearchSuggestions({ items, trending, typedQuery, onSelect }: Props) {
  const showTyped =
    Boolean(typedQuery?.trim()) &&
    !items.some((item) => item.text.toLowerCase() === typedQuery!.trim().toLowerCase());

  if (items.length === 0 && !showTyped) return null;

  return (
    <View style={styles.box}>
      {trending ? <Text style={styles.heading}>Trending searches</Text> : null}
      {items.map((item) => (
        <Pressable
          key={item.text}
          onPress={() => onSelect(item.text)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Ionicons
            name={trending ? "trending-up" : "search"}
            size={16}
            color={colors.textTertiary}
          />
          <Text style={styles.text} numberOfLines={1}>
            {item.text}
          </Text>
        </Pressable>
      ))}
      {showTyped ? (
        <Pressable
          onPress={() => onSelect(typedQuery!.trim())}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-forward" size={16} color={colors.teal} />
          <Text style={styles.searchFor} numberOfLines={1}>
            Search for “{typedQuery!.trim()}”
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    overflow: "hidden",
  },
  heading: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: colors.textTertiary,
    textTransform: "uppercase",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  pressed: {
    backgroundColor: colors.subtle,
  },
  text: {
    flex: 1,
    fontFamily: fonts.sansRegular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  searchFor: {
    flex: 1,
    fontFamily: fonts.sansSemibold,
    fontSize: 15,
    color: colors.teal,
  },
});
