import { iOS, Android } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesBlurView";
@iOS({ language: "swift", implementation: { className: "HybridPagesBlurView" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesBlurView" } })
export declare class PagesBlurView extends View {
  public constructor();
  target?: View;
  intensity: number;
  tint: string;
  reduction: number;
  legacyHeaderShadow: boolean;
  progressive: boolean;
  direction: string;
}
