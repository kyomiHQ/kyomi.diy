// Existing tab-bar spring constants and Reanimated analytical spring equations are retained.
// Nitro documents native property animation and RAF scheduling; its duration/dampingRatio spring
// cannot express original stiffness170/damping24/mass1 directly, so sample the original scalar curve.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard } from "nitro-ui-renderer";
import type { SharedViewProps } from "nitro-ui-renderer";
import { useReducedMotion } from "@hooks/use-reduced-motion";
import { SPRING } from "../lib/constants";
export type SpringConfig = { damping: number; stiffness: number; mass: number };
export function springStep(
  current: number,
  velocity: number,
  to: number,
  dt: number,
  config: SpringConfig,
) {
  const omega0 = Math.sqrt(config.stiffness / config.mass),
    zeta = config.damping / (2 * Math.sqrt(config.stiffness * config.mass)),
    t = Math.min(64, Math.max(0, dt)) / 1000,
    x0 = current - to;
  if (zeta < 1) {
    const omega1 = omega0 * Math.sqrt(1 - zeta * zeta),
      sin = Math.sin(omega1 * t),
      cos = Math.cos(omega1 * t),
      envelope = Math.exp(-zeta * omega0 * t);
    const fragment = envelope * (sin * ((velocity + zeta * omega0 * x0) / omega1) + x0 * cos);
    return {
      position: to + fragment,
      velocity:
        -zeta * omega0 * fragment +
        envelope * (cos * (velocity + zeta * omega0 * x0) - omega1 * x0 * sin),
    };
  }
  const envelope = Math.exp(-omega0 * t),
    term = x0 + (velocity + omega0 * x0) * t;
  return {
    position: to + envelope * term,
    velocity: envelope * (-omega0 * term + velocity + omega0 * x0),
  };
}
const energy = (x: number, v: number, c: SpringConfig) =>
  (c.mass * v * v + c.stiffness * x * x) / 2;
export function useScalarMotion(initial: number) {
  const [value, setValue] = useState(initial),
    current = useRef(initial),
    frame = useRef(0),
    velocity = useRef(0),
    reduce = useRef(false);
  reduce.current = useReducedMotion();
  const api = useMemo(() => {
    const stop = () => {
      cancelAnimationFrame(frame.current);
      velocity.current = 0;
    };
    const commit = (next: number) => {
      current.current = next;
      setValue(next);
    };
    return {
      stop,
      jump: (next: number) => {
        stop();
        commit(next);
      },
      timing: (to: number, duration: number) => {
        stop();
        if (reduce.current) {
          commit(to);
          return;
        }
        const from = current.current,
          start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / duration)),
            eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
          commit(from + (to - from) * eased);
          if (t < 1) frame.current = requestAnimationFrame(tick);
        };
        frame.current = requestAnimationFrame(tick);
      },
      spring: (to: number, config: SpringConfig) => {
        cancelAnimationFrame(frame.current);
        if (reduce.current) {
          velocity.current = 0;
          commit(to);
          return;
        }
        let last = performance.now();
        const initialEnergy = energy(current.current - to, velocity.current, config);
        const tick = (now: number) => {
          const result = springStep(current.current, velocity.current, to, now - last, config);
          last = now;
          velocity.current = result.velocity;
          if (
            initialEnergy === 0 ||
            energy(to - result.position, result.velocity, config) / initialEnergy <= 6e-9
          ) {
            velocity.current = 0;
            commit(to);
          } else {
            commit(result.position);
            frame.current = requestAnimationFrame(tick);
          }
        };
        frame.current = requestAnimationFrame(tick);
      },
    };
  }, []);
  useEffect(() => () => api.stop(), [api]);
  return { value, ...api };
}
export const interpolate = (
  value: number,
  a: number,
  b: number,
  c: number,
  d: number,
  clamp = true,
) => {
  const t = (value - a) / (b - a);
  return c + (d - c) * (clamp ? Math.max(0, Math.min(1, t)) : t);
};
export function useAnimation(initialTab = 0, pillWidth: number, gap: number) {
  const search = useScalarMotion(0),
    [activeTab, setActiveTab] = useState(initialTab),
    [isSearchActive, setIsSearchActive] = useState(false);
  const toggleSearch = useCallback(() => {
    const opening = !isSearchActive;
    if (!opening) void Keyboard.dismiss();
    search.spring(opening ? 1 : 0, SPRING);
    setIsSearchActive(opening);
  }, [isSearchActive, search.spring]);
  const sp = search.value;
  return {
    activeTab,
    setActiveTab,
    isSearchActive,
    toggleSearch,
    searchProgress: sp,
    pillLayout: {
      marginRight: interpolate(sp, 0, 0.6, gap, 0),
      width: interpolate(sp, 0, 0.6, pillWidth, 0),
    } satisfies SharedViewProps["layout"],
    pillStyle: {
      opacity: interpolate(sp, 0, 0.3, 1, 0),
      translateX: interpolate(sp, 0, 0.6, 0, -pillWidth * 0.3),
    } satisfies SharedViewProps["style"],
  };
}
