import type { SharedViewProps } from "nitro-ui-renderer";
import { Blur, type BlurProps } from "./blur";
export const CHROME_BLUR_BLEED = 44;
type Props = SharedViewProps &
  Pick<BlurProps, "intensity" | "direction"> & { tint?: "light" | "dark" };
/** Exact native alpha mask/scrim stop arrays from this component's original gradient strings. */
export function ProgressiveBlur({
  intensity = 64,
  direction = "top",
  tint = "dark",
  ...rest
}: Props) {
  return <Blur {...rest} intensity={intensity} direction={direction} tint={tint} progressive />;
}
