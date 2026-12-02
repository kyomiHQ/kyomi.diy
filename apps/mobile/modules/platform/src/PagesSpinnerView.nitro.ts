import { iOS, Android } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesSpinnerView";
@iOS({ language: "swift", implementation: { className: "HybridPagesSpinnerView" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesSpinnerView" } })
export declare class PagesSpinnerView extends View {
  public constructor();
  color: number;
  size: number;
}
