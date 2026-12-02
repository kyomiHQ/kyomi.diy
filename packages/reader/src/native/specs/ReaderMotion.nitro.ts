// Exact original code-copy cubic curve is absent from stock AnimationCurve enum.
import { Android, iOS, type HybridObject } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/ReaderMotion";
@iOS({ language: "swift", implementation: { className: "HybridReaderMotion" } })
@Android({ language: "kotlin", implementation: { className: "HybridReaderMotion" } })
export declare class ReaderMotion extends HybridObject {
  public constructor();
  animate(view: View, opacity: number, scale: number, duration: number): ListenerSubscription;
}
