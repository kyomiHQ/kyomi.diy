import { useEffect } from "react";
import { nativePlatform } from "@lib/platform";
import { readingProgressSync } from "../lib/progress-store";

/** Sends reading progress that could not be sent, now and each time the app returns to the foreground. */
export function useBufferedProgressRetry() {
  useEffect(() => {
    void readingProgressSync.retryBuffered();

    const subscription = nativePlatform.addAppStateListener((foreground) => {
      if (foreground) void readingProgressSync.retryBuffered();
    });
    return () => subscription.remove();
  }, []);
}
