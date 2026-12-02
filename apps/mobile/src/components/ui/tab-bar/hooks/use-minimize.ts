import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import type { ScrollState } from "../../header/scroll";
import { createMinimizeState, type MinimizeState } from "./minimize-state";
export { MIN_SCROLL_Y, COLLAPSE_DISTANCE, EXPAND_DISTANCE } from "./minimize-state";
const Context = createContext<MinimizeState | null>(null);
export function TabBarMinimizeProvider({ children }: PropsWithChildren) {
  const value = useMemo(createMinimizeState, []);
  return createElement(Context, { value }, children);
}
export function useOptionalTabBarMinimize() {
  return useContext(Context);
}
const neverSubscribe = () => () => {};
const notMinimized = () => false;
export function useTabBarMinimized() {
  const state = useOptionalTabBarMinimize();
  return useSyncExternalStore(
    state?.subscribe ?? neverSubscribe,
    state?.getSnapshot ?? notMinimized,
    notMinimized,
  );
}
export type NativeListScrollEvent = { y: number; maxY: number };
export function useTabBarMinimizeNativeScroll(
  scrollY: ScrollState,
  {
    offset = 0,
    onScroll,
  }: {
    offset?: number;
    onScroll?: (y: number) => void;
  } = {},
) {
  const state = useOptionalTabBarMinimize();
  return useCallback(
    (event: NativeListScrollEvent) => {
      const y = event.y + offset;
      scrollY.set(y);
      onScroll?.(y);
      state?.track(Math.min(y, Math.max(event.maxY + offset, 0)));
    },
    [state, scrollY, offset, onScroll],
  );
}
/** Feed this callback from the app-owned native observer; stock ScrollView has no onScroll prop. */
export function useTabBarMinimizeScroll(scrollY: ScrollState) {
  return useTabBarMinimizeNativeScroll(scrollY);
}
