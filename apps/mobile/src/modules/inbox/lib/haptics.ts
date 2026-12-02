// Native capability binding: https://nitro-ui.com/docs/native-modules
import { Platform } from "nitro-ui-core";
import { nativePlatform } from "@lib/platform";

export function triggerSavedToggleHaptic(nextIsSaved: boolean): Promise<void> {
  const kind = Platform.OS === "android" ? (nextIsSaved ? "toggle-on" : "toggle-off") : "selection";
  // Haptic failures do not fail the saved-state mutation, matching the existing boundary.
  try {
    return Promise.resolve(nativePlatform.haptic(kind)).catch(() => undefined);
  } catch {
    return Promise.resolve();
  }
}
