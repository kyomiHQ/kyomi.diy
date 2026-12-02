import { iOS, Android } from "nitro-core";
import type { View, Label } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesSelectableTextView";
@iOS({ language: "swift", implementation: { className: "HybridPagesSelectableTextView" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesSelectableTextView" } })
export declare class PagesSelectableTextView extends View {
  public constructor();
  source?: Label;
  refresh(): void;
}
