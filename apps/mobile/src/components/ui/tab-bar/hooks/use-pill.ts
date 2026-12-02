import { useRef } from "react";
import type { DragPoint } from "@pages/mobile-platform";
import { useScalarMotion } from "./use-animation";
import { SPRING_BOUNCY } from "../lib/constants";
/** Local feedback used by the existing pill and search controls; no tab selection occurs during drag. */
export function usePullFeedback(
  width: number,
  height: number,
  onPress?: () => void,
  allowPull = true,
) {
  const pressed = useScalarMotion(0),
    overflowX = useScalarMotion(0),
    overflowY = useScalarMotion(0),
    touchX = useScalarMotion(width / 2),
    touchY = useScalarMotion(height / 2),
    glow = useScalarMotion(0),
    dragging = useRef(false);
  function begin(x: number, y: number) {
    dragging.current = false;
    overflowX.stop();
    overflowY.stop();
    glow.stop();
    touchX.jump(x);
    touchY.jump(y);
    pressed.timing(1, 80);
    glow.jump(1);
  }
  function end() {
    pressed.timing(0, 150);
    glow.timing(2, 300);
    overflowX.spring(0, SPRING_BOUNCY);
    overflowY.spring(0, SPRING_BOUNCY);
  }
  return {
    pressed: pressed.value,
    overflowX: overflowX.value,
    overflowY: overflowY.value,
    touchX: touchX.value,
    touchY: touchY.value,
    glowProgress: glow.value,
    begin,
    end,
    onPressIn: () => {
      dragging.current = false;
      begin(width / 2, height / 2);
    },
    onPressOut: () => {
      if (!dragging.current) end();
    },
    onPress: () => {
      if (!dragging.current) onPress?.();
    },
    onDrag: allowPull
      ? (point: DragPoint) => {
          if (point.phase === "began") {
            begin(point.x, point.y);
            dragging.current = true;
          }
          if (point.phase === "changed") {
            touchX.jump(point.x);
            touchY.jump(point.y);
            overflowX.jump(point.x < 0 ? point.x : point.x > width ? point.x - width : 0);
            overflowY.jump(point.y < 0 ? point.y : point.y > height ? point.y - height : 0);
          }
          if (point.phase === "ended" || point.phase === "cancelled") {
            end();
          }
        }
      : undefined,
  };
}
export type PullFeedback = ReturnType<typeof usePullFeedback>;
export function usePill(width: number, height: number) {
  return usePullFeedback(width, height);
}
