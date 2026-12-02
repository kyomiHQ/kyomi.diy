// Same Better Auth manager interfaces used by @better-auth/expo, backed by native lifecycle.
import {
  kFocusManager,
  kOnlineManager,
  type FocusManager,
  type OnlineManager,
} from "better-auth/client";
import { nativePlatform } from "./platform";
const focused = new Set<(value: boolean) => void>();
const online = new Set<(value: boolean) => void>();
const focusManager: FocusManager = {
  subscribe(listener) {
    focused.add(listener);
    return () => {
      focused.delete(listener);
    };
  },
  setFocused(value) {
    for (const listener of focused) listener(value);
  },
  setup() {
    const subscription = nativePlatform.addAppStateListener((value) =>
      focusManager.setFocused(value),
    );
    return () => subscription.remove();
  },
};
const onlineManager: OnlineManager = {
  isOnline: true,
  subscribe(listener) {
    online.add(listener);
    return () => {
      online.delete(listener);
    };
  },
  setOnline(value) {
    onlineManager.isOnline = value;
    for (const listener of online) listener(value);
  },
  setup() {
    const subscription = nativePlatform.addOnlineListener((value) =>
      onlineManager.setOnline(value),
    );
    return () => subscription.remove();
  },
};
export function installAuthLifecycle(): void {
  Object.defineProperty(globalThis, kFocusManager, { value: focusManager, configurable: true });
  Object.defineProperty(globalThis, kOnlineManager, { value: onlineManager, configurable: true });
}
