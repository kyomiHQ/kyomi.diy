import { RemoteImage } from "@ui/remote-image";
import { buildFaviconUrlCandidates } from "@pages/ingest/favicon/browser";
import { useState, useLayoutEffect, useRef } from "react";
import { useColorScheme, View, type ViewRef } from "nitro-ui-renderer";
import { nativePlatform } from "@lib/platform";
import { RssIcon } from "@/components/icons/rss";
import { resolveMobileApiUrl } from "@/lib/api";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

/** Favicons are squircles everywhere: the corner radius scales with the icon, on a continuous curve. */
export const FAVICON_RADIUS_RATIO = 0.25;

export type FeedFaviconProps = {
  faviconUrl: string | null;
  feedUrl: string;
  siteUrl: string | null;
  title: string;
  size?: number;
};

export function FeedFavicon({ faviconUrl, feedUrl, siteUrl, title, size = 22 }: FeedFaviconProps) {
  const candidateUrls = buildFaviconUrlCandidates(faviconUrl, siteUrl, feedUrl).map((url) =>
    url.startsWith("/api/") ? resolveMobileApiUrl(url) : url,
  );

  return (
    <FeedFaviconImage
      candidateUrls={candidateUrls}
      key={candidateUrls.join("\n")}
      size={size}
      title={title}
    />
  );
}

type FeedFaviconImageProps = {
  candidateUrls: string[];
  size: number;
  title: string;
};

function FeedFaviconImage({ candidateUrls, size, title }: FeedFaviconImageProps) {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loadedFaviconUrl, setLoadedFaviconUrl] = useState<string | null>(null);
  const scheme = useColorScheme();
  const { mutedForeground } = getMobileSurfaceTheme(scheme);
  const ref = useRef<ViewRef | null>(null);
  const faviconSource = candidateUrls[candidateIndex];
  const hasLoadedFavicon = faviconSource !== undefined && loadedFaviconUrl === faviconSource;

  useLayoutEffect(() => {
    if (ref.current)
      nativePlatform.configureAccessibility(ref.current, {
        label: hasLoadedFavicon ? undefined : `${title} feed`,
      });
  });
  return (
    <View
      ref={ref}
      layout={{
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        height: size,
        width: size,
      }}
      style={{
        cornerCurve: "continuous",
        cornerRadius: size * FAVICON_RADIUS_RATIO,
        background: scheme === "dark" ? "rgba(27, 27, 27, 0.85)" : "rgba(249, 247, 245, 0.85)",
      }}
    >
      {!hasLoadedFavicon ? <RssIcon color={mutedForeground} size={size * 0.6} /> : null}
      {faviconSource ? (
        <RemoteImage
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          key={faviconSource}
          onLoad={() => {
            setLoadedFaviconUrl(faviconSource);
          }}
          onError={() => {
            setLoadedFaviconUrl(null);
            setCandidateIndex((current) => Math.min(current + 1, candidateUrls.length));
          }}
          resizeMode="contain"
          url={faviconSource}
          layout={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      ) : null}
    </View>
  );
}
