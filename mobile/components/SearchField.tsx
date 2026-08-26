import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { colors, fonts, radii, spacing } from "@/theme/tokens";

type Props = {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  autoFocus?: boolean;
};

export function SearchField({
  placeholder = "Search artists, techniques, paintings, references…",
  value,
  onChangeText,
  onSubmit,
  onFocus,
  onBlur,
  autoFocus,
}: Props) {
  return (
    <View style={styles.field}>
      <Pressable onPress={onSubmit} hitSlop={8} accessibilityLabel="Search">
        <Ionicons name="search" size={18} color={colors.textTertiary} />
      </Pressable>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        style={styles.input}
        returnKeyType="search"
        blurOnSubmit
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        onSubmitEditing={onSubmit}
        onFocus={onFocus}
        onBlur={onBlur}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText?.("")}
          hitSlop={8}
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontFamily: fonts.sansRegular,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 2,
  },
});
