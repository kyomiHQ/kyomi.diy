import { navigationRef, router, openInitialRoute } from "./navigation";
import { redirectSystemPath } from "../app/+native-intent";
const pending: { path: string; initial: boolean }[] = [];
let dispatching = false;
/** Defer until session/assets are ready; drain one action per committed core state change. */
export function enqueueIncomingURL(url: string, initial = false) {
  const redirected = redirectSystemPath({ path: url, initial });
  if (redirected === null) return;
  const path = redirected.replace(/^pages:\/\//i, "/");
  pending.push({ path, initial });
  flushIncomingURLs();
}
export function navigationDidChange() {
  dispatching = false;
  flushIncomingURLs();
}
export function flushIncomingURLs() {
  if (dispatching || !navigationRef.isReady()) return;
  while (pending.length) {
    const next = pending.shift()!;
    dispatching = true;
    const handled = next.initial ? openInitialRoute(next.path) : router.push(next.path);
    if (handled) return;
    dispatching = false;
  }
}
