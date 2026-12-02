import { useMemo, useSyncExternalStore } from "react";

/** App-owned native scroll offset. Native scroll observers supply values; this does not emulate worklets. */
export type ScrollState = {
  get(): number;
  set(value: number): void;
  subscribe(listener: () => void): () => void;
};

export function createScrollState(initial = 0): ScrollState {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(value, next)) return;
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
export function useScrollState(initial = 0): ScrollState {
  return useMemo(() => createScrollState(initial), []);
}
export function useScrollOffset(scroll: ScrollState): number {
  return useSyncExternalStore(scroll.subscribe, scroll.get, scroll.get);
}
