// Generated target contract supplied by root; never an ambient/no-op native implementation.
import { iOS, Android, type HybridObject } from "nitro-core";
import type { ListenerSubscription } from "nitro-ui-renderer";
import type { View, Label } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesViewTraits";
export type AccessibilityOptions = {
  label?: string;
  hint?: string;
  role?: string;
  hidden?: boolean;
  accessible?: boolean;
  disabled?: boolean;
  selected?: boolean;
  expanded?: boolean;
  valueText?: string;
  valueMin?: number;
  valueMax?: number;
  valueNow?: number;
  identifier?: string;
};
export type TextOptions = {
  tracking?: number;
  tabularNumbers?: boolean;
  allowFontScaling?: boolean;
  maxFontSizeMultiplier?: number;
  minimumScaleFactor?: number;
  allowsTightening?: boolean;
};
@iOS({ language: "swift", implementation: { className: "HybridPagesViewTraits" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesViewTraits" } })
export declare class PagesViewTraits extends HybridObject {
  public constructor();
  getDisplayScale(): number;
  getFontScale(): number;
  getTextMetricsVersion(): number;
  addTextMetricsListener(callback: () => void): ListenerSubscription;
  configureAccessibility(view: View, options: AccessibilityOptions): void;
  configureText(label: Label, options: TextOptions): void;
}
