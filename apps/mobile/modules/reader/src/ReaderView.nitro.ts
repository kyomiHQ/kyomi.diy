// Binding: https://nitro-ui.com/docs/native-modules (0.2.1).
// Custom view: nitro-ui-navigation/src/specs/NavigationTabs.nitro.ts.
import { Android, iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/ReaderView";
@iOS({ language: "swift", implementation: { className: "HybridReaderView" } })
@Android({ language: "kotlin", implementation: { className: "HybridReaderView" } })
export declare class ReaderView extends View {
  public constructor();
  /** Trusted app-built HTML shell, never publisher input. */
  documentHtml: string;
  /** Quoted JSON props, never JS source. */
  stateJson: string;
  /** Stable article/island content; separate from settings to preserve DOM object identity. */
  documentJson: string;
  /** false for matchContents islands, true for full article. */
  scrollEnabled: boolean;
  /** Full reader uses native automatic safe-area insets; nested matchContents islands use never. */
  isReaderRoot: boolean;
  onMessage?: (message: string) => void;
}
