import colors from "@/constants/colors";

/**
 * Returns the dark design tokens for MarketLint.
 * MarketLint is a dark-first fintech app. Dark tokens always apply.
 */
export function useColors() {
  const palette = (colors as Record<string, typeof colors.light>).dark ?? colors.light;
  return { ...palette, radius: colors.radius };
}
