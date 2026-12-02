import type { ReactElement } from "react";
import type { LayoutLength } from "nitro-ui-renderer";
import type { HexColor, SkeletonColorMode } from "./palette";
export type SkeletonProps = {
  readonly children?: ReactElement | null;
  readonly colorMode?: SkeletonColorMode;
  readonly delay?: number;
  readonly height?: LayoutLength;
  readonly width?: LayoutLength;
  readonly radius?: number | "round" | "square";
  readonly show?: boolean;
  readonly surfaceColor?: HexColor;
  // Actual used animation contract; unsupported overrides must be mapped by caller, not ignored.
  readonly transition?: {
    translateX?: {
      delay?: number;
      duration?: number;
      loop?: boolean;
      repeatReverse?: boolean;
      type?: "timing";
    };
  };
};
export type SkeletonLinesProps = Pick<SkeletonProps, "delay" | "radius" | "surfaceColor"> & {
  readonly gap?: number;
  readonly lineHeight: number;
  readonly widths: readonly LayoutLength[];
};
