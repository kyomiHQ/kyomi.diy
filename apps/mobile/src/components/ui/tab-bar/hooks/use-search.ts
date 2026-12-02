import { nativePlatform } from "@lib/platform";
import { usePullFeedback } from "./use-pill";
export function useSearch(
  onToggleSearch: () => void,
  width: number,
  height: number,
  allowPull = true,
) {
  return usePullFeedback(
    width,
    height,
    () => {
      nativePlatform.haptic("light");
      onToggleSearch();
    },
    allowPull,
  );
}
