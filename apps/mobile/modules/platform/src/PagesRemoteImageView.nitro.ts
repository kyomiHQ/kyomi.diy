import { iOS, Android } from "nitro-core";
import type { View, Image } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesRemoteImageView";
export type RemoteImageFit = "contain" | "cover";
@iOS({ language: "swift", implementation: { className: "HybridPagesRemoteImageView" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesRemoteImageView" } })
export declare class PagesRemoteImageView extends View {
  public constructor();
  source?: string;
  fit: RemoteImageFit;
  sourceAspectRatio?: number;
  placeholder?: Image;
  transitionMs: number;
  original: boolean;
  recyclingKey?: string;
  ignoresInvertColors: boolean;
  onLoad?: () => void;
  onError?: () => void;
}
