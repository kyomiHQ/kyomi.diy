import { iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesSymbolView";
@iOS({ language: "swift", implementation: { className: "HybridPagesSymbolView" } })
export declare class PagesSymbolView extends View {
  public constructor();
  name: string;
  weight: string;
  color?: number;
}
