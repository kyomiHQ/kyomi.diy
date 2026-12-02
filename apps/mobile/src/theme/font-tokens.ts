/** Renderer-neutral font names, weights and numeric sizes shared with the browser reader. */
// Use the fonts' PostScript names so SwiftUI's Font.custom resolves each face.
export const FONT_FAMILIES = {
  inter: {
    regular: "Inter-Regular",
    medium: "Inter-Medium",
    semibold: "Inter-SemiBold",
    bold: "Inter-Bold",
  },
  // Reader typography matches the web reader: Newsreader for prose and headings, JetBrains Mono for code.
  newsreader: {
    regular: "Newsreader-Regular",
    italic: "Newsreader-Italic",
    semibold: "Newsreader-SemiBold",
    semiboldItalic: "Newsreader-SemiBoldItalic",
    bold: "Newsreader-Bold",
    boldItalic: "Newsreader-BoldItalic",
  },
  jetbrainsMono: {
    regular: "JetBrainsMono-Regular",
    medium: "JetBrainsMono-Medium",
  },
} as const;

export const FONT_WEIGHTS = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

export const SWIFT_FONT_WEIGHTS = {
  regular: "regular",
  medium: "medium",
  semibold: "semibold",
  bold: "bold",
} as const;

export function createFontSizes(platform: "ios" | "android") {
  function platformValue<T>(ios: T, android: T): T {
    return platform === "android" ? android : ios;
  }
  return {
    largeTitle: platformValue(34, 32),
    navigationTitle: platformValue(28, 24),
    toolbarTitle: 20,
    compactTitle: 17,
    hero: platformValue(30, 28),
    screenTitle: 24,
    sectionTitle: platformValue(22, 24),
    bodyLarge: platformValue(17, 16),
    body: 16,
    bodyMedium: platformValue(15, 14),
    bodySmall: platformValue(13, 12),
    button: platformValue(17, 14),
    input: platformValue(17, 16),
    otp: 22,
    meta: 14,
    readerSource: 14,
    readerBody: platformValue(17, 16),
    readerTitleMin: platformValue(30, 24),
    readerTitleMax: platformValue(40, 32),
    badgeDefault: 15,
    badgeLarge: 17,
    badgeSmall: 13,
    badgeExtraSmall: 10,
  } as const;
}
