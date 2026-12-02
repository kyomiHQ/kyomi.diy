// Existing direction reducer localized from hooks/use-minimize.ts. Geometry/thresholds unchanged.
export const MIN_SCROLL_Y = 24;
export const COLLAPSE_DISTANCE = 10;
export const EXPAND_DISTANCE = 6;

export function createMinimizeState() {
  let minimized = false;
  let lastScrollY = 0;
  let accumulatedDistance = 0;
  let direction = 0;
  const listeners = new Set<() => void>();
  const setMinimized = (next: boolean) => {
    if (next === minimized) return;
    minimized = next;
    for (const listener of listeners) listener();
  };
  return {
    getSnapshot: () => minimized,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reset: () => {
      lastScrollY = accumulatedDistance = direction = 0;
      setMinimized(false);
    },
    track: (y: number) => {
      const delta = y - lastScrollY;
      lastScrollY = y;
      if (y <= MIN_SCROLL_Y) {
        accumulatedDistance = direction = 0;
        setMinimized(false);
        return;
      }
      const nextDirection = delta > 0 ? 1 : delta < 0 ? -1 : direction;
      if (nextDirection === 0) return;
      if (nextDirection !== direction) {
        direction = nextDirection;
        accumulatedDistance = 0;
      }
      accumulatedDistance += Math.abs(delta);
      if (nextDirection === 1 && accumulatedDistance >= COLLAPSE_DISTANCE) {
        accumulatedDistance = 0;
        setMinimized(true);
      } else if (nextDirection === -1 && accumulatedDistance >= EXPAND_DISTANCE) {
        accumulatedDistance = 0;
        setMinimized(false);
      }
    },
  };
}
export type MinimizeState = ReturnType<typeof createMinimizeState>;
