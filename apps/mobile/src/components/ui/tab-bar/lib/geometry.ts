// Geometry localized from the existing tab-bar constants; callers provide Nitro window width.
export function calculateTabBarMetrics(screenWidth: number, os: "ios" | "android") {
  // --- Layout ---

  const TAB_BAR_HORIZONTAL_PADDING = 16;
  const TAB_BAR_GAP = 36;

  const PILL_HEIGHT = os === "android" ? 56 : 52;
  const SEARCH_ACTIVE_HEIGHT = os === "android" ? 48 : 44;
  const PILL_BORDER_RADIUS = PILL_HEIGHT / 2;
  const SEARCH_ACTIVE_RADIUS = SEARCH_ACTIVE_HEIGHT / 2;

  // The 25 pt image-set canvas includes visible padding. The first two glyphs
  // render at 28 pt; the selector retains its 25 pt optical size.
  const PRIMARY_TAB_ICON_SIZE = 28;
  const SELECTOR_TAB_ICON_SIZE = 25;
  const SEARCH_ICON_SIZE = 25;
  const ICON_PADDING = 4;

  const SEARCH_BUTTON_SIZE = 52;
  const SEARCH_BAR_RADIUS = PILL_BORDER_RADIUS;

  const TOTAL_WIDTH = screenWidth - 2 * TAB_BAR_HORIZONTAL_PADDING;
  const CLOSE_BUTTON_SIZE = SEARCH_ACTIVE_HEIGHT;
  const SEARCH_BAR_WIDTH = TOTAL_WIDTH - CLOSE_BUTTON_SIZE;

  const TAB_BAR_BOTTOM_PADDING = os === "android" ? 16 : 12;

  // --- Tab Zone Constants (Tabs 1 & 2 regular width, Tab 3 selector at 0.6x width) ---

  const MAX_PILL_WIDTH = TOTAL_WIDTH - TAB_BAR_GAP - SEARCH_BUTTON_SIZE;
  const FULL_USABLE_PILL_WIDTH = MAX_PILL_WIDTH - 2 * ICON_PADDING;
  const TAB_WIDTH_SCALE = 0.8;

  const SELECTOR_RATIO = 0.6;
  const REGULAR_TAB_WIDTH = (FULL_USABLE_PILL_WIDTH / (2 + SELECTOR_RATIO)) * TAB_WIDTH_SCALE;
  const SELECTOR_TAB_WIDTH = REGULAR_TAB_WIDTH * SELECTOR_RATIO;
  const PILL_WIDTH = 2 * ICON_PADDING + 2 * REGULAR_TAB_WIDTH + SELECTOR_TAB_WIDTH;
  const TAB_ITEM_HEIGHT = PILL_HEIGHT - 8;
  const TAB_ITEM_RADIUS = TAB_ITEM_HEIGHT / 2;

  const TAB_WIDTHS = [REGULAR_TAB_WIDTH, REGULAR_TAB_WIDTH, SELECTOR_TAB_WIDTH] as const;

  const TABS_START = ICON_PADDING;
  const TAB_CENTER_XS = [
    ICON_PADDING + REGULAR_TAB_WIDTH * 0.5,
    ICON_PADDING + REGULAR_TAB_WIDTH * 1.5,
    ICON_PADDING + REGULAR_TAB_WIDTH * 2 + SELECTOR_TAB_WIDTH * 0.5,
  ] as const;

  return {
    TAB_BAR_HORIZONTAL_PADDING,
    TAB_BAR_GAP,
    PILL_HEIGHT,
    SEARCH_ACTIVE_HEIGHT,
    PILL_BORDER_RADIUS,
    SEARCH_ACTIVE_RADIUS,
    PRIMARY_TAB_ICON_SIZE,
    SELECTOR_TAB_ICON_SIZE,
    SEARCH_ICON_SIZE,
    ICON_PADDING,
    SEARCH_BUTTON_SIZE,
    SEARCH_BAR_RADIUS,
    TOTAL_WIDTH,
    CLOSE_BUTTON_SIZE,
    SEARCH_BAR_WIDTH,
    TAB_BAR_BOTTOM_PADDING,
    SELECTOR_RATIO,
    REGULAR_TAB_WIDTH,
    SELECTOR_TAB_WIDTH,
    PILL_WIDTH,
    TAB_ITEM_HEIGHT,
    TAB_ITEM_RADIUS,
    TAB_WIDTHS,
    TABS_START,
    TAB_CENTER_XS,
  };
}
// --- Liquid Glass Physics ---

const MAX_PULL = 60;
const MAX_STRETCH = 0.1;
const MAX_COMPRESS = 0.12;

export function liquidGlassTransform(
  pressed: number,
  overflowX: number,
  overflowY: number,
  halfW: number,
  halfH: number,
) {
  const pressScale = interpolate(pressed, [0, 1], [1, 1.02]);

  const signX = overflowX < 0 ? -1 : 1;
  const dampedX = signX * MAX_PULL * (1 - 1 / (Math.abs(overflowX) / MAX_PULL + 1));
  const signY = overflowY < 0 ? -1 : 1;
  const dampedY = signY * MAX_PULL * (1 - 1 / (Math.abs(overflowY) / MAX_PULL + 1));

  const absDX = Math.abs(dampedX);
  const absDY = Math.abs(dampedY);

  const stretchX = interpolate(absDX, [0, MAX_PULL], [0, MAX_STRETCH], "clamp");
  const stretchY = interpolate(absDY, [0, MAX_PULL], [0, MAX_STRETCH], "clamp");

  const compressX = interpolate(absDY, [0, MAX_PULL], [0, MAX_COMPRESS], "clamp");
  const compressY = interpolate(absDX, [0, MAX_PULL], [0, MAX_COMPRESS], "clamp");

  return {
    translateX: signX * halfW * stretchX,
    translateY: signY * halfH * stretchY,
    scaleX: pressScale * (1 + stretchX) * (1 - compressX),
    scaleY: pressScale * (1 + stretchY) * (1 - compressY),
  };
}

function interpolate(
  value: number,
  input: readonly [number, number],
  output: readonly [number, number],
  clamp?: "clamp",
) {
  let progress = (value - input[0]) / (input[1] - input[0]);
  if (clamp) progress = Math.max(0, Math.min(1, progress));
  return output[0] + (output[1] - output[0]) * progress;
}

export type TabBarMetrics = ReturnType<typeof calculateTabBarMetrics>;
