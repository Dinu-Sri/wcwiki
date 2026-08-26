/**
 * wcWIKI mobile design tokens.
 * Visual source: docs/mobile/ui-design-references/*.png
 * Do not scatter raw color literals through screens — import from here.
 */
export const colors = {
  canvas: "#F8F7F2",
  card: "#FFFEFB",
  subtle: "#F1EFE8",
  studio: "#2A2E32",

  textPrimary: "#20201E",
  textSecondary: "#5C5A54",
  textTertiary: "#8A877E",
  textOnTeal: "#FFFFFF",

  teal: "#3F6F6E",
  tealSoft: "#E7F0EF",
  gold: "#C4A35A",
  sage: "#8FA38A",

  border: "#E6E2D8",
  tabInactive: "#9A968C",

  success: "#2F6F4F",
  warning: "#B5812F",
  error: "#A33B32",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  massive: 48,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

export const fonts = {
  serifRegular: "SourceSerif4_400Regular",
  serifItalic: "SourceSerif4_400Regular_Italic",
  serifSemibold: "SourceSerif4_600SemiBold",
  serifBold: "SourceSerif4_700Bold",
  sansRegular: "Manrope_400Regular",
  sansMedium: "Manrope_500Medium",
  sansSemibold: "Manrope_600SemiBold",
  sansBold: "Manrope_700Bold",
} as const;

export const shadows = {
  card: {
    shadowColor: "#20201E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
} as const;

/** Height of the tab icons + labels, not including the system nav inset. */
export const TAB_BAR_CONTENT_HEIGHT = 56;

/**
 * Place the tab bar above Android 3-button / gesture nav and the iOS home
 * indicator. Hardware-button phones report a 0 inset, so we keep a small
 * minimum pad rather than leaving a dead gap.
 */
export function makeTabBarStyle(bottomInset: number) {
  const paddingBottom = Math.max(bottomInset, 8);
  return {
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    height: TAB_BAR_CONTENT_HEIGHT + paddingBottom,
    paddingTop: 6,
    paddingBottom,
  };
}
