// Localized from Nitro's useSafeAreaInsets external-store implementation:
// https://github.com/margelo/nitro-ui/blob/1ff4958/packages/nitro-ui-renderer/src/hooks/useSafeAreaInsets.ts
// Size source: ViewController.addOnSizeChangedListener and view.getFrame().
import { nativePlatform } from "@lib/platform";
import { useMemo, useSyncExternalStore } from "react";
import { useRootContext } from "nitro-ui-renderer";
export function useWindowDimensions() {
  const controller = useRootContext();
  const store = useMemo(() => {
    const frame = controller.view.getFrame();
    let snapshot = {
      width: frame.width,
      height: frame.height,
      fontScale: nativePlatform.getFontScale(),
    };
    return {
      getSnapshot: () => {
        const frame = controller.view.getFrame();
        const fontScale = nativePlatform.getFontScale();
        if (
          frame.width !== snapshot.width ||
          frame.height !== snapshot.height ||
          fontScale !== snapshot.fontScale
        )
          snapshot = { width: frame.width, height: frame.height, fontScale };
        return snapshot;
      },
      subscribe: (onChange: () => void) => {
        const subscription = controller.addOnSizeChangedListener((size) => {
          if (size.width === snapshot.width && size.height === snapshot.height) return;
          snapshot = {
            width: size.width,
            height: size.height,
            fontScale: nativePlatform.getFontScale(),
          };
          onChange();
        });
        const metrics = nativePlatform.addTextMetricsListener(onChange);
        return () => {
          subscription.remove();
          metrics.remove();
        };
      },
    };
  }, [controller]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
