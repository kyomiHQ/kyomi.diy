// Custom view registration: nitro-ui.com/docs/native-modules + renderer ViewRegistry/ViewPropSetters.
// Native algorithm preserves expo-blur's original platform implementation without its Expo/RN host.
import { useLayoutEffect, useRef, type RefObject } from "react";
import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import { PagesBlurView, PagesBlurTarget } from "@pages/mobile-platform";
export type BlurTargetRef = PagesBlurTarget;
export type BlurTargetProps = SharedViewProps;
export type BlurProps = SharedViewProps & {
  target?: RefObject<PagesBlurTarget | null>;
  intensity?: number;
  tint?: "default" | "light" | "dark" | "systemThickMaterial" | "systemChromeMaterial";
  reduction?: number;
  legacyHeaderShadow?: boolean;
  progressive?: boolean;
  direction?: "top" | "bottom";
};
type NativeBlurProps = Omit<BlurProps, "target"> & { target?: PagesBlurTarget };
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesBlurView: { view: PagesBlurView; props: NativeBlurProps };
    PagesBlurTarget: { view: PagesBlurTarget; props: BlurTargetProps };
  }
}
export const BlurTarget = registerView(
  "PagesBlurTarget",
  () => new PagesBlurTarget(),
  viewPropsSetters,
);
const BlurHost = registerView("PagesBlurView", () => new PagesBlurView(), {
  ...viewPropsSetters,
  target: (view, value) => {
    view.target = value;
  },
  intensity: (view, value) => {
    view.intensity = value ?? 50;
  },
  tint: (view, value) => {
    view.tint = value ?? "light";
  },
  reduction: (view, value) => {
    view.reduction = value ?? 4;
  },
  legacyHeaderShadow: (view, value) => {
    view.legacyHeaderShadow = value ?? false;
  },
  progressive: (view, value) => {
    view.progressive = value ?? false;
  },
  direction: (view, value) => {
    view.direction = value ?? "top";
  },
});
export function Blur({
  target,
  intensity = 50,
  tint = "light",
  reduction = 4,
  legacyHeaderShadow = false,
  progressive = false,
  direction = "top",
  ...props
}: BlurProps) {
  const ref = useRef<PagesBlurView | null>(null);
  // Child mount ordering can populate target after render. Resolve it at the commit boundary.
  useLayoutEffect(() => {
    if (ref.current) ref.current.target = target?.current ?? undefined;
  });
  return (
    <BlurHost
      {...props}
      ref={ref}
      intensity={intensity}
      tint={tint}
      reduction={reduction}
      legacyHeaderShadow={legacyHeaderShadow}
      progressive={progressive}
      direction={direction}
      isUserInteractionEnabled={false}
    />
  );
}
