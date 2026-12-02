import { iOS, Android } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesInteractionView";
export type DragPhase = "began" | "changed" | "ended" | "cancelled";
export type DragPoint = { phase: DragPhase; x: number; y: number };
export type HitInsets = { top: number; right: number; bottom: number; left: number };
export type PointerEvents = "auto" | "none" | "box-none" | "box-only";
@iOS({ language: "swift", implementation: { className: "HybridPagesInteractionView" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesInteractionView" } })
export declare class PagesInteractionView extends View {
  public constructor();
  dragEnabled: boolean;
  dragMinDistance: number;
  onDrag?: (point: DragPoint) => void;
  disabled: boolean;
  hitSlop: HitInsets;
  pointerEvents: PointerEvents;
  pressedOpacity: number;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
}
