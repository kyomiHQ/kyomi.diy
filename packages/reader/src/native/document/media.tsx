import { ImageLoader } from "nitro-ui-renderer/hybrids";
import { ReaderFrame } from "./frame";
import { List, createListDataSource, Image, View, type ViewRef } from "nitro-ui-renderer";
import { Pressable } from "@pages/ui/native/pressable";
import { RichText, measureRichContent } from "./rich-text";
import { renderInlines } from "./inline-runs";
import {
  useCallback,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import type { ReaderBlock, ReaderImage, ReaderInline, ReaderPlacement } from "../../core/document";
import { keyedByContent } from "../../core/keys";
import { useReaderNative } from "./context";

import { imageAspectRatio } from "./style";
import { inlinesToText } from "./text";

const IMAGE_RADIUS = 6;
function remoteImage(url: string) {
  return new ImageLoader(async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Reader image request failed: ${response.status}`);
    return response.arrayBuffer();
  });
}

function useMediaRenderer() {
  const { host, theme } = useReaderNative();
  return useCallback(
    (
      image: ReaderImage,
      options: {
        fit?: "cover" | "contain";
        aspectRatio?: number;
        caption?: string | undefined;
        radius?: number;
      },
    ): ReactElement => {
      const aspectRatio = options.aspectRatio ?? imageAspectRatio(image);
      const label = image.alt || options.caption || undefined;
      const open = host.openImage ? () => host.openImage?.(image, options.caption) : undefined;
      if (host.renderImage) {
        return host.renderImage({
          image,
          aspectRatio,
          accessibilityLabel: label,
          radius: options.radius ?? IMAGE_RADIUS,
          fit: options.fit ?? "cover",
          onPress: open,
        });
      }
      return (
        <Pressable
          accessibilityLabel={label ?? "Image"}
          accessibilityRole="imagebutton"
          disabled={!open}
          onPress={open}
          layout={{ aspectRatio, overflow: "hidden", width: "100%" }}
          style={{
            background: theme.colors.codeBackground,
            cornerRadius: options.radius ?? IMAGE_RADIUS,
          }}
        >
          <Image
            resizeMode={options.fit === "contain" ? "contain" : "cover"}
            image={remoteImage(image.src)}
            layout={{ height: "100%", width: "100%" }}
          />
        </Pressable>
      );
    },
    [host, theme],
  );
}

function placementStyle(placement: ReaderPlacement, bleed: number) {
  switch (placement) {
    case "full":
      return { marginHorizontal: -bleed };
    case "wide":
      return { marginHorizontal: -bleed / 2 };
    case "start":
      return { alignSelf: "flex-start" as const, width: "50%" as const };
    case "end":
      return { alignSelf: "flex-end" as const, width: "50%" as const };
    default:
      return undefined;
  }
}

export function Caption({
  caption,
  credit,
}: {
  readonly caption?: readonly ReaderInline[] | undefined;
  readonly credit?: readonly ReaderInline[] | undefined;
}) {
  const { theme } = useReaderNative();
  if (!caption?.length && !credit?.length) return null;
  const style = {
    color: theme.colors.muted,
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize * 0.82,
    lineHeight: theme.fontSize * 0.82 * 1.45,
  };
  return (
    <View layout={{ gap: 2, marginTop: 8 }}>
      {caption?.length ? (
        <RichText selectable typography={style} inlines={caption}></RichText>
      ) : null}
      {credit?.length ? <RichText selectable typography={style} inlines={credit}></RichText> : null}
    </View>
  );
}

export function FigureBlock({
  block,
}: {
  readonly block: Extract<ReaderBlock, { type: "figure" }>;
}) {
  const { theme } = useReaderNative();
  const renderMedia = useMediaRenderer();
  return (
    <ReaderFrame accessibilityRole="image" layout={placementStyle(block.placement, theme.bleed)}>
      {renderMedia(block.image, {
        caption: inlinesToText(block.caption) || undefined,
        fit: "contain",
      })}
      <Caption caption={block.caption} credit={block.credit} />
    </ReaderFrame>
  );
}

type GalleryItem = Extract<ReaderBlock, { type: "gallery" }>["items"][number];

const CAROUSEL_GAP = 8;

// Virtualized: photo essays can hold dozens of images, and each cell has a fixed width.
function CarouselGallery({ block }: { readonly block: Extract<ReaderBlock, { type: "gallery" }> }) {
  const native = useReaderNative();
  const { theme } = native;
  const renderMedia = useMediaRenderer();
  const itemWidth = Math.round(theme.columnWidth * 0.86);
  const stride = itemWidth + CAROUSEL_GAP;
  const source = useMemo(() => createListDataSource<{ image: GalleryItem }>(), []);
  useEffect(() => {
    source.replaceData(
      block.items.map((data, index) => ({
        type: "image",
        key: galleryItemKey(data, index),
        data,
        width: index === block.items.length - 1 ? itemWidth : stride,
      })),
    );
  }, [source, block.items, itemWidth, stride]);
  const carousel = useRef<ViewRef | null>(null);
  const { host } = useReaderNative();
  useEffect(() => {
    if (carousel.current) {
      host.native.configureScroll(carousel.current, {
        snapToInterval: stride,
        decelerationRate: "fast",
      });
      host.native.configureAccessibility(carousel.current, {
        label: `Gallery of ${block.items.length} images`,
      });
    }
  }, [host, stride, block.items.length]);
  // RN0.86 VirtualizedList._createRenderMask retains initialNumToRender(3) cells,
  // then sizes horizontal content from those plus its actually rendered window.
  // Stock Nitro List needs an explicit cross-axis size, so retain that initial floor and
  // measure later captions only as real recycled cells mount; do not scan the whole essay.
  const measurement = useMemo(() => {
    const initialKeys = new Set(block.items.slice(0, 3).map(galleryItemKey));
    const cache = new Map<string, number>();
    const tokens = new Map<string, object>();
    const measure = (item: GalleryItem, index: number) => {
      const key = galleryItemKey(item, index);
      const known = cache.get(key);
      if (known !== undefined) return known;
      const height =
        itemWidth / imageAspectRatio(item.image, 4 / 3) +
        ((item.caption?.length ?? 0) > 0
          ? measureRichContent(
              renderInlines(
                item.caption!,
                { ...native, fontScale: theme.fontScale },
                `gallery.${index}`,
              ),
              {
                color: theme.colors.muted,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSize * 0.82,
                lineHeight: theme.fontSize * 0.82 * 1.45,
              },
              itemWidth,
              native,
            ) + 8
          : 0);
      cache.set(key, height);
      return height;
    };
    const floor = Math.max(0, ...block.items.slice(0, 3).map(measure));
    return { measure, floor, initialKeys, cache, tokens };
  }, [block.items, itemWidth, native, theme]);
  const [mounted, setMounted] = useState(() => ({
    measurement,
    heights: new Map<string, number>(),
  }));
  const mount = useCallback(
    (key: string, height: number) => {
      const token = {};
      measurement.tokens.set(key, token);
      setMounted((current) => {
        const heights = new Map(current.measurement === measurement ? current.heights : []);
        heights.set(key, height);
        return { measurement, heights };
      });
      return () => {
        if (measurement.tokens.get(key) !== token) return;
        measurement.tokens.delete(key);
        if (!measurement.initialKeys.has(key)) measurement.cache.delete(key);
        setMounted((current) => {
          if (current.measurement !== measurement || !current.heights.has(key)) return current;
          const heights = new Map(current.heights);
          heights.delete(key);
          return { measurement, heights };
        });
      };
    },
    [measurement],
  );
  const height = Math.max(
    measurement.floor,
    ...(mounted.measurement === measurement ? mounted.heights.values() : []),
  );
  const renderers = useMemo(
    () => ({
      image: ({ item, index }: { item: { key: string; data: GalleryItem }; index: number }) => (
        <CarouselCell
          key={item.key}
          item={item.data}
          itemKey={item.key}
          index={index}
          width={itemWidth}
          renderMedia={renderMedia}
          measure={measurement.measure}
          mount={mount}
        />
      ),
    }),
    [itemWidth, renderMedia, measurement, mount],
  );
  return (
    <View layout={placementStyle(block.placement, theme.bleed)}>
      <View ref={carousel} layout={{ height }}>
        <List
          horizontal
          dataSource={source}
          estimatedItemSize={stride}
          showsHorizontalScrollIndicator={false}
          renderers={renderers}
        />
      </View>
      <Caption caption={block.caption} />
    </View>
  );
}

/** A mounted Nitro cell is the lifecycle boundary for noninitial caption measurement. */
function CarouselCell({
  item,
  itemKey,
  index,
  width,
  renderMedia,
  measure,
  mount,
}: {
  item: GalleryItem;
  itemKey: string;
  index: number;
  width: number;
  renderMedia: ReturnType<typeof useMediaRenderer>;
  measure: (item: GalleryItem, index: number) => number;
  mount: (key: string, height: number) => () => void;
}) {
  useLayoutEffect(
    () => mount(itemKey, measure(item, index)),
    [item, itemKey, index, measure, mount],
  );
  return (
    <View layout={{ width }}>
      {renderMedia(item.image, {
        caption: inlinesToText(item.caption) || undefined,
        fit: "cover",
        aspectRatio: imageAspectRatio(item.image, 4 / 3),
      })}
      <Caption caption={item.caption} />
    </View>
  );
}

function galleryItemKey(item: GalleryItem, index: number): string {
  return `${item.image.src}.${index}`;
}

export function GalleryBlock({
  block,
}: {
  readonly block: Extract<ReaderBlock, { type: "gallery" }>;
}) {
  const { theme } = useReaderNative();
  const renderMedia = useMediaRenderer();
  const gap = 8;

  if (block.layout === "carousel") {
    return <CarouselGallery block={block} />;
  }

  const columns = 2;
  const cell = (theme.columnWidth - gap * (columns - 1)) / columns;
  return (
    <View layout={placementStyle(block.placement, theme.bleed)}>
      <View layout={{ flexDirection: "row", flexWrap: "wrap", gap }}>
        {keyedByContent(block.items).map(({ item, key }) => (
          <View key={key} layout={{ width: cell }}>
            {renderMedia(item.image, {
              caption: inlinesToText(item.caption) || undefined,
              fit: "cover",
              aspectRatio: 1,
            })}
          </View>
        ))}
      </View>
      <Caption caption={block.caption} />
    </View>
  );
}

export function MediaFileBlock({
  block,
}: {
  readonly block: Extract<ReaderBlock, { type: "video" | "audio" }>;
}) {
  const { host, theme } = useReaderNative();
  const renderMedia = useMediaRenderer();
  const source = block.sources[0];
  if (!source) return null;
  const isVideo = block.type === "video";
  const label = isVideo ? "Play video" : (block.title ?? "Play audio");
  const poster: ReaderImage | undefined =
    isVideo && block.poster
      ? { src: block.poster, alt: "", width: block.width, height: block.height }
      : undefined;
  return (
    <View layout={isVideo ? placementStyle(block.placement, theme.bleed) : undefined}>
      <Pressable
        accessibilityHint="Opens in the system player"
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={() => host.openUrl(source.url)}
        layout={{ borderWidth: 1, overflow: "hidden" }}
        style={{
          background: theme.colors.card,
          borderColor: theme.colors.border,
          cornerRadius: 10,
        }}
      >
        {poster
          ? renderMedia(poster, {
              aspectRatio: poster.width && poster.height ? poster.width / poster.height : 16 / 9,
              radius: 0,
            })
          : null}
        <View layout={{ padding: 12 }}>
          <RichText
            typography={{
              color: theme.colors.foreground,
              fontFamily: theme.fonts.strong,
              fontSize: theme.fontSize * 0.9,
            }}
          >
            {isVideo ? "▶  Play video" : `♪  ${label}`}
          </RichText>
        </View>
      </Pressable>
      <Caption caption={block.caption} />
    </View>
  );
}
