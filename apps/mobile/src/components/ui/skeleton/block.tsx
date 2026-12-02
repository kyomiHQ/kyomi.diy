// Native gradient/animation contract: nitro-ui.com/docs/components/view and /docs/animations.
// Existing palette, show/group, dimensions/radius and2000ms timing are retained from block.native.tsx.
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { View, useColorScheme, type ViewRef } from "nitro-ui-renderer";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { getSkeletonPalette } from "./palette";
import type { SkeletonProps } from "./types";
import { skeletonEase, shimmerProgress } from "./motion";
const GroupContext = createContext<boolean | undefined>(undefined);
const DEFAULT_SIZE = 32;
const SHIMMER_DURATION_MS = 2000;
export function Skeleton({
  children,
  colorMode: mode,
  delay = 0,
  height,
  width,
  radius = 8,
  show,
  surfaceColor,
  transition,
}: SkeletonProps) {
  const group = useContext(GroupContext);
  const scheme = useColorScheme();
  const reducedMotion = useReducedMotion();
  const colorMode = mode ?? (scheme === "dark" ? "dark" : "light");
  const palette = getSkeletonPalette(
    colorMode,
    surfaceColor ?? getMobileSurfaceTheme(colorMode).background,
  );
  const active = show ?? group ?? !children;
  const frame = useRef<ViewRef | null>(null);
  const gradient = useRef<ViewRef | null>(null);
  const timing = transition?.translateX;
  useEffect(() => {
    if (reducedMotion) return;
    let frameId: ReturnType<typeof requestAnimationFrame>;
    const started = performance.now();
    const initialOpacity = gradient.current?.opacity ?? 0;
    const initialX = gradient.current?.translation.x ?? 0;
    const duration = timing?.duration ?? SHIMMER_DURATION_MS;
    const startDelay = timing?.delay ?? delay;
    const loop = timing?.loop !== false;
    const animate = (now: number) => {
      const host = frame.current,
        sheen = gradient.current;
      if (!host || !sheen) return;
      const size = host.getFrame().width;
      const elapsed = now - started;
      sheen.opacity =
        initialOpacity + ((active ? 1 : 0) - initialOpacity) * skeletonEase(elapsed / 200);
      if (size > 0) {
        const progress = shimmerProgress(
          elapsed,
          duration,
          startDelay,
          active && loop,
          timing?.repeatReverse !== false,
        );
        sheen.setTranslation(
          active
            ? -size * progress
            : initialX + (-size - initialX) * skeletonEase(elapsed / duration),
          0,
          0,
        );
      }
      if (
        (active && (loop || elapsed < startDelay + duration)) ||
        elapsed < 200 ||
        (active && size <= 0)
      )
        frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [
    active,
    reducedMotion,
    delay,
    timing?.delay,
    timing?.duration,
    timing?.loop,
    timing?.repeatReverse,
  ]);
  const fallback = children ? "100%" : DEFAULT_SIZE;
  const block = (
    <View
      ref={frame}
      isUserInteractionEnabled={false}
      layout={{
        width: width ?? fallback,
        height: height ?? fallback,
        position: "absolute",
        top: 0,
        left: 0,
        overflow: "hidden",
      }}
      style={{
        background: active ? palette.backgroundColor : undefined,
        cornerRadius: radius === "round" ? 99999 : radius === "square" ? 0 : radius,
      }}
    >
      {!reducedMotion ? (
        <View
          ref={gradient}
          layout={{ width: "200%", height: "100%", position: "absolute" }}
          style={{
            opacity: 0,
            background: {
              type: "linear-gradient",
              colors: palette.colors,
              start: { x: 0.1, y: 1 },
              end: { x: 1, y: 1 },
            },
          }}
        />
      ) : null}
    </View>
  );
  return (
    <View
      layout={{
        minHeight: height ?? (children ? undefined : DEFAULT_SIZE),
        minWidth: width ?? (children ? undefined : DEFAULT_SIZE),
      }}
    >
      {children}
      {block}
    </View>
  );
}
Skeleton.Group = function SkeletonGroup({
  children,
  show,
}: {
  children: ReactNode;
  show: boolean;
}) {
  return <GroupContext value={show}>{children}</GroupContext>;
};
