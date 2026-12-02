import { iOS, Android } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesBlurTarget";
@iOS({ language: "swift", implementation: { className: "HybridPagesBlurTarget" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesBlurTarget" } })
export declare class PagesBlurTarget extends View {
  public constructor();
}
