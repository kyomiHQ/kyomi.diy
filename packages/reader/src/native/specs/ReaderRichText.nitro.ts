// Custom native view pattern: https://nitro-ui.com/docs/native-modules.
// UIKit UITextView / Android Spannable preserve selected text, styled runs and inline actions.
import { Android, iOS } from "nitro-core";
import type { Label, View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/ReaderRichText";
@iOS({ language: "swift", implementation: { className: "HybridReaderRichText" } })
@Android({ language: "kotlin", implementation: { className: "HybridReaderRichText" } })
export declare class ReaderRichText extends View {
  public constructor();
  /** Unmounted stock Labels resolve each distinct bundled font/paragraph style. */
  sources: Label[];
  /** Validated app-built text runs/actions/attachment boxes; never executable HTML or JavaScript. */
  runsJson: string;
  selectable: boolean;
  fontScale: number;
  maximumFontScale: number;
  numberOfLines: number;
  onAction?: (id: string, longPress: boolean) => void;
  refresh(): void;
  /** Exact text layout measurement for a horizontal gallery caption at its fixed cell width. */
  measureHeight(width: number): number;
  /** Unwrapped intrinsic width for existing horizontal code/math surfaces. */
  measureWidth(): number;
}
