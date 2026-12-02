import { useSyncExternalStore } from "react";
import { nativePlatform } from "@lib/platform";
const getSnapshot = () => nativePlatform.isReduceMotionEnabled();
const subscribe = (listener: () => void) => {
  const subscription = nativePlatform.addReduceMotionListener(listener);
  return () => subscription.remove();
};
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
