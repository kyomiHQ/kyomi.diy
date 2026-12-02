import { iOS, Android } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/ReaderZoomView";
@iOS({ language: "swift", implementation: { className: "HybridReaderZoomView" } })
@Android({ language: "kotlin", implementation: { className: "HybridReaderZoomView" } })
export declare class ReaderZoomView extends View {
  public constructor();
}
