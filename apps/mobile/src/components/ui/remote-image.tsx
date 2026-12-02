// App-owned native image host reuses original ExpoImage's SDWebImage/Glide codecs/caching/animation.
// Nitro custom-host contract: /docs/native-modules + ViewRegistry.ts.
import { useLayoutEffect, useMemo, useRef } from "react";
import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import { PagesRemoteImageView } from "@pages/mobile-platform";
import type { Image } from "nitro-ui-renderer/hybrids";
import { nativePlatform } from "@lib/platform";
import { createThumbhashImage } from "@lib/images";
import { accessibilityOptions, type AccessibilityProps } from "@ui/accessibility";
type NativeProps = SharedViewProps & {
  source: string;
  fit: "cover" | "contain";
  sourceAspectRatio?: number;
  placeholder?: Image;
  transitionMs: number;
  original: boolean;
  recyclingKey?: string;
  ignoresInvertColors: boolean;
  onLoad?: () => void;
  onError?: () => void;
};
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesRemoteImageView: { view: PagesRemoteImageView; props: NativeProps };
  }
}
const ImageHost = registerView("PagesRemoteImageView", () => new PagesRemoteImageView(), {
  ...viewPropsSetters,
  source: (view, value) => {
    view.source = value;
  },
  fit: (view, value) => {
    view.fit = value;
  },
  sourceAspectRatio: (view, value) => {
    view.sourceAspectRatio = value;
  },
  placeholder: (view, value) => {
    view.placeholder = value;
  },
  transitionMs: (view, value) => {
    view.transitionMs = value;
  },
  original: (view, value) => {
    view.original = value;
  },
  recyclingKey: (view, value) => {
    view.recyclingKey = value;
  },
  ignoresInvertColors: (view, value) => {
    view.ignoresInvertColors = value;
  },
  onLoad: (view, value) => {
    view.onLoad = value;
  },
  onError: (view, value) => {
    view.onError = value;
  },
});
export type RemoteImageProps = SharedViewProps &
  AccessibilityProps & {
    url: string;
    placeholder?: string;
    transition?: number;
    resizeMode: "cover" | "contain";
    sourceAspectRatio?: number;
    decodeSize?: "view" | "original";
    recyclingKey?: string;
    ignoresInvertColors?: boolean;
    onLoad?: () => void;
    onError?: () => void;
  };
export function RemoteImage({
  url,
  placeholder,
  transition = 0,
  resizeMode,
  sourceAspectRatio,
  decodeSize = "view",
  recyclingKey,
  ignoresInvertColors = false,
  onLoad,
  onError,
  layout,
  style,
  ...a11y
}: RemoteImageProps) {
  const thumb = useMemo(() => createThumbhashImage(placeholder), [placeholder]);
  const ref = useRef<PagesRemoteImageView | null>(null);
  useLayoutEffect(() => {
    if (ref.current)
      nativePlatform.configureAccessibility(
        ref.current,
        accessibilityOptions({
          ...a11y,
          accessibilityRole: "image",
          accessible: a11y.accessible ?? Boolean(a11y.accessibilityLabel),
        }),
      );
  });
  return (
    <ImageHost
      ref={ref}
      source={url}
      fit={resizeMode}
      sourceAspectRatio={sourceAspectRatio}
      placeholder={thumb}
      transitionMs={transition}
      original={decodeSize === "original"}
      recyclingKey={recyclingKey}
      ignoresInvertColors={ignoresInvertColors}
      onLoad={onLoad}
      onError={onError}
      layout={{ overflow: "hidden", ...layout }}
      style={style}
      isUserInteractionEnabled={false}
    />
  );
}
