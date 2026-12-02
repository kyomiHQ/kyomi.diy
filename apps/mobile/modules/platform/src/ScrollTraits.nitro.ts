// Public custom binding: https://nitro-ui.com/docs/native-modules.
// Stock 0.2.1 ScrollView/List deliberately do not expose scroll callbacks or imperative scrolling.
import { Android, iOS, type HybridObject } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/ScrollTraits";
export type VisibleListItem = {
  index: number;
  key?: string;
  x: number;
  y: number;
  width: number;
  height: number;
};
export type ScrollMetrics = {
  y: number;
  maxY: number;
  viewportHeight: number;
  contentHeight: number;
  dragging: boolean;
  decelerating: boolean;
};
export type InsetAdjustment = "automatic" | "never" | "always" | "scrollableAxes";
export type KeyboardDismissMode = "none" | "on-drag" | "interactive";
export type IndicatorInsets = { top?: number; bottom?: number; left?: number; right?: number };
export type DecelerationRate = "fast" | "normal";
export type ScrollOptions = {
  snapToInterval?: number;
  decelerationRate?: DecelerationRate;
  insetAdjustment?: InsetAdjustment;
  minimumZoomScale?: number;
  maximumZoomScale?: number;
  centerContent?: boolean;
  keyboardDismissMode?: KeyboardDismissMode;
  indicatorInsets?: IndicatorInsets;
};
@iOS({ language: "swift", implementation: { className: "HybridScrollTraits" } })
@Android({ language: "kotlin", implementation: { className: "HybridScrollTraits" } })
export declare class ScrollTraits extends HybridObject {
  public constructor();
  getVisibleListItems(view: View, minimumItemVisiblePercent: number): VisibleListItem[];
  scrollToListIndex(view: View, index: number, alignment: number, animated: boolean): void;
  observeScroll(view: View, callback: (metrics: ScrollMetrics) => void): ListenerSubscription;
  scrollTo(view: View, y: number, animated: boolean): void;
  configureScroll(view: View, options: ScrollOptions): void;
}
