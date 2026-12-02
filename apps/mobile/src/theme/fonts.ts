// Bundled font props: https://nitro-ui.com/docs/components/text
import { Platform } from "nitro-ui-core";
import type { TextProps } from "nitro-ui-renderer";
import { Label } from "nitro-ui-renderer/hybrids";
import { nativePlatform } from "@lib/platform";
import interRegular from "@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf";
import interMedium from "@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf";
import interSemibold from "@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf";
import interBold from "@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf";
import newsreaderRegular from "@expo-google-fonts/newsreader/400Regular/Newsreader_400Regular.ttf";
import jetbrainsRegular from "@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf";

import newsreaderItalic from "@expo-google-fonts/newsreader/400Regular_Italic/Newsreader_400Regular_Italic.ttf";
import newsreaderSemibold from "@expo-google-fonts/newsreader/600SemiBold/Newsreader_600SemiBold.ttf";
import newsreaderSemiboldItalic from "@expo-google-fonts/newsreader/600SemiBold_Italic/Newsreader_600SemiBold_Italic.ttf";
import newsreaderBold from "@expo-google-fonts/newsreader/700Bold/Newsreader_700Bold.ttf";
import newsreaderBoldItalic from "@expo-google-fonts/newsreader/700Bold_Italic/Newsreader_700Bold_Italic.ttf";
import jetbrainsMedium from "@expo-google-fonts/jetbrains-mono/500Medium/JetBrainsMono_500Medium.ttf";

import { FONT_FAMILIES, FONT_WEIGHTS, SWIFT_FONT_WEIGHTS, createFontSizes } from "./font-tokens";
export { FONT_FAMILIES, FONT_WEIGHTS, SWIFT_FONT_WEIGHTS } from "./font-tokens";
export const FONT_SIZES = createFontSizes(Platform.OS);

function platformValue<T>(ios: T, android: T): T {
  return Platform.OS === "android" ? android : ios;
}

export const FONT_STYLES = {
  largeTitle: {
    font: interBold,
    fontSize: FONT_SIZES.largeTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.bold,
    lineHeight: platformValue(41, 40),
  },
  navigationTitle: {
    font: interBold,
    fontSize: FONT_SIZES.navigationTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.bold,
    lineHeight: platformValue(34, 32),
  },
  toolbarTitle: {
    font: interSemibold,
    fontSize: FONT_SIZES.toolbarTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: 24,
  },
  compactTitle: {
    font: interSemibold,
    fontSize: FONT_SIZES.compactTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(22, 20),
  },
  hero: {
    font: interSemibold,
    fontSize: FONT_SIZES.hero,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(36, 34),
  },
  screenTitle: {
    font: interSemibold,
    fontSize: FONT_SIZES.screenTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(29, 32),
  },
  sectionTitle: {
    font: interSemibold,
    fontSize: FONT_SIZES.sectionTitle,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(28, 32),
  },
  bodyLarge: {
    font: interRegular,
    fontSize: FONT_SIZES.bodyLarge,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(24, 24),
  },
  body: {
    font: interRegular,
    fontSize: FONT_SIZES.body,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(22, 24),
  },
  bodyMedium: {
    font: interRegular,
    fontSize: FONT_SIZES.bodyMedium,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(21, 20),
  },
  bodyMediumMedium: {
    font: interMedium,
    fontSize: FONT_SIZES.bodyMedium,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: platformValue(21, 20),
  },
  bodySmall: {
    font: interRegular,
    fontSize: FONT_SIZES.bodySmall,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(18, 16),
  },
  button: {
    font: interSemibold,
    fontSize: FONT_SIZES.button,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(22, 20),
  },
  input: {
    font: interRegular,
    fontSize: FONT_SIZES.input,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(24, 24),
  },
  otp: {
    font: interSemibold,
    fontSize: FONT_SIZES.otp,
    fontWeight: SWIFT_FONT_WEIGHTS.semibold,
    lineHeight: platformValue(27, 28),
  },
  meta: {
    font: interMedium,
    fontSize: FONT_SIZES.meta,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: platformValue(18, 20),
  },
  readerSource: {
    font: interRegular,
    fontSize: FONT_SIZES.readerSource,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(18, 20),
  },
  readerBody: {
    font: newsreaderRegular,
    fontSize: FONT_SIZES.readerBody,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(29, 27),
  },
  error: {
    font: interRegular,
    fontSize: FONT_SIZES.bodySmall,
    fontWeight: SWIFT_FONT_WEIGHTS.regular,
    lineHeight: platformValue(18, 16),
  },
  badgeDefault: {
    font: interMedium,
    fontSize: FONT_SIZES.badgeDefault,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: 18,
  },
  badgeLarge: {
    font: interMedium,
    fontSize: FONT_SIZES.badgeLarge,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: 20,
  },
  badgeSmall: {
    font: interMedium,
    fontSize: FONT_SIZES.badgeSmall,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: 16,
  },
  badgeExtraSmall: {
    font: interMedium,
    fontSize: FONT_SIZES.badgeExtraSmall,
    fontWeight: SWIFT_FONT_WEIGHTS.medium,
    lineHeight: 12,
  },
} satisfies Record<string, Pick<TextProps, "font" | "fontSize" | "fontWeight" | "lineHeight">>;

export type MobileFontStyle = (typeof FONT_STYLES)[keyof typeof FONT_STYLES];

// Stock Label resolves packaged fonts in both development and release; register those
// resolved faces for the existing SwiftUI Font.custom PostScript names used by native controls.
let registered = false;
export function registerMobileFonts(): void {
  if (registered) return;
  const assets = [
    interRegular,
    interMedium,
    interSemibold,
    interBold,
    newsreaderRegular,
    newsreaderItalic,
    newsreaderSemibold,
    newsreaderSemiboldItalic,
    newsreaderBold,
    newsreaderBoldItalic,
    jetbrainsRegular,
    jetbrainsMedium,
  ];
  const probes = assets.map((font) => {
    const label = new Label();
    label.font = font;
    label.fontSize = 17;
    label.afterUpdate();
    return label;
  });
  nativePlatform.registerFonts(probes);
  registered = true;
}

export const FONT_ASSETS_BY_FAMILY = {
  [FONT_FAMILIES.inter.regular]: interRegular,
  [FONT_FAMILIES.inter.medium]: interMedium,
  [FONT_FAMILIES.inter.semibold]: interSemibold,
  [FONT_FAMILIES.inter.bold]: interBold,
  [FONT_FAMILIES.newsreader.regular]: newsreaderRegular,
  [FONT_FAMILIES.newsreader.italic]: newsreaderItalic,
  [FONT_FAMILIES.newsreader.semibold]: newsreaderSemibold,
  [FONT_FAMILIES.newsreader.semiboldItalic]: newsreaderSemiboldItalic,
  [FONT_FAMILIES.newsreader.bold]: newsreaderBold,
  [FONT_FAMILIES.newsreader.boldItalic]: newsreaderBoldItalic,
  [FONT_FAMILIES.jetbrainsMono.regular]: jetbrainsRegular,
  [FONT_FAMILIES.jetbrainsMono.medium]: jetbrainsMedium,
} as const;
