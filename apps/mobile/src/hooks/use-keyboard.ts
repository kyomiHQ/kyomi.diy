// Native controller-scoped subscription: https://nitro-ui.com/docs/keyboard/use-keyboard-inset
// Keyboard dismissal: packages/nitro-ui-renderer/src/specs/Keyboard.nitro.ts
import { useCallback } from "react";
import { Keyboard, useKeyboardInset, useSafeAreaInsets } from "nitro-ui-renderer";
export function useKeyboard() {
  const coveredInset = useKeyboardInset();
  const safeArea = useSafeAreaInsets();
  // Existing consumers expect full docked keyboard height, while Nitro returns the overlap above safe area.
  const height = coveredInset > 0 ? coveredInset + safeArea.bottom : 0;
  const dismissKeyboard = useCallback(() => {
    void Keyboard.dismiss();
  }, []);
  return { height, isVisible: height > 0, dismissKeyboard };
}
