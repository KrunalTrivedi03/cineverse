import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";

/**
 * One typeface for the whole app: Plus Jakarta Sans (clean, modern, tabular figures for amounts).
 * Only four weights are bundled to keep the app small. Deep imports on purpose: importing the package root
 * would bundle every weight.
 */
export const FONT_ASSETS = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};

export const FONT = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
} as const;

let ready = false;
/** Called once the fonts have loaded. Until then (or if loading fails) text falls back to the system font. */
export const setFontsReady = (v: boolean) => {
  ready = v;
};
export const fontsReady = () => ready;

/** Maps a CSS-style fontWeight to the matching font file name (custom fonts have one file per weight). */
export function familyFor(weight?: string | number): string {
  const w =
    weight === "bold"
      ? 700
      : weight === "normal" || weight === undefined
        ? 400
        : Number(weight);
  if (w >= 700) return FONT.bold;
  if (w >= 600) return FONT.semibold;
  if (w >= 500) return FONT.medium;
  return FONT.regular;
}
