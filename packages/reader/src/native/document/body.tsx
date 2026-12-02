import {
  List,
  View,
  createListDataSource,
  type ListProps,
  type ListItem,
  type ViewRef,
} from "nitro-ui-renderer";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactElement,
} from "react";
import type { ReaderDocument } from "../../core/document";
import { BlockView } from "./blocks";
import { ProseRun } from "./prose";
import { ReaderNativeProvider, type ReaderNativeHost } from "./context";
import { planDocument, type ReaderSegment } from "./plan";
import type { ReaderNativeTheme } from "./theme";
import { useReadingTracking, type NativeReadingSample } from "./tracking";
const RESTORE_REVEAL_FALLBACK_MS = 1500;
type Rows = { header: null; segment: ReaderSegment };
export type NativeDocumentBodyHandle = { scrollToAnchor: (anchor: string) => boolean };
export type NativeDocumentBodyProps = {
  document: ReaderDocument;
  theme: ReaderNativeTheme;
  host: ReaderNativeHost;
  inset: number;
  header?: ReactElement | null;
  bottomInset?: number;
  initialIndex?: number;
  onScrollIndexChange?: (index: number) => void;
  initialProgress?: number;
  onReadingProgress?: (sample: NativeReadingSample) => void;
  onFirstContentLayout?: () => void;
  listProps?: Partial<Omit<ListProps<Rows>, "dataSource" | "renderers">>;
};
/** Stock recycling List; native geometry supplies the original10% viewability/progress contract. */
export const NativeDocumentBody = forwardRef<NativeDocumentBodyHandle, NativeDocumentBodyProps>(
  function NativeDocumentBody(props, ref) {
    const {
      document,
      theme,
      host,
      inset,
      header,
      bottomInset = 0,
      initialIndex,
      initialProgress,
      listProps,
      onScrollIndexChange,
      onFirstContentLayout,
      onReadingProgress,
    } = props;
    const plan = useMemo(() => planDocument(document), [document]);
    const container = useRef<ViewRef | null>(null),
      headerRef = useRef<ViewRef | null>(null);
    const source = useMemo(() => createListDataSource<Rows>(), []);
    const rows = useMemo<ListItem<Rows>[]>(
      () => [
        { type: "header", key: "header", data: null },
        ...plan.segments.map((data) => ({ type: "segment" as const, key: data.key, data })),
      ],
      [plan],
    );
    useEffect(() => {
      source.replaceData(rows);
    }, [source, rows]);
    const revealed = useRef(false);
    const reveal = useCallback(() => {
      if (revealed.current) return;
      revealed.current = true;
      onFirstContentLayout?.();
    }, [onFirstContentLayout]);
    const listRef = useRef({
      scrollToOffset: ({ offset, animated = false }: { offset: number; animated?: boolean }) => {
        if (container.current) host.native.scrollTo(container.current, offset, animated);
      },
    });
    listRef.current.scrollToOffset = ({ offset, animated = false }) => {
      if (container.current) host.native.scrollTo(container.current, offset, animated);
    };
    const tracking = useReadingTracking({
      bottomInset,
      initialProgress,
      listRef,
      onReadingProgress,
      onRestoreSettled: reveal,
    });
    useEffect(() => {
      if (initialProgress === undefined) return;
      const timer = setTimeout(reveal, RESTORE_REVEAL_FALLBACK_MS);
      return () => clearTimeout(timer);
    }, [initialProgress, reveal]);
    const scrollToAnchor = useCallback(
      (anchor: string) => {
        const index = plan.anchorIndex[anchor];
        if (index === undefined) return false;
        if (container.current)
          host.native.scrollToListIndex(container.current, index + 1, 0, !theme.reduceMotion);
        return true;
      },
      [plan, host, theme.reduceMotion],
    );
    useImperativeHandle(ref, () => ({ scrollToAnchor }), [scrollToAnchor]);
    const value = useMemo(
      () => ({
        theme,
        host: { ...host, scrollToAnchor: host.scrollToAnchor ?? scrollToAnchor },
        footnotes: plan.footnotes,
      }),
      [theme, host, scrollToAnchor, plan],
    );
    const latest = useRef({ tracking, onScrollIndexChange, reveal, initialProgress });
    latest.current = { tracking, onScrollIndexChange, reveal, initialProgress };
    useEffect(() => {
      const view = container.current;
      if (!view) return;
      let dragging = false;
      let content = -1,
        viewport = -1,
        headerHeight = -1;
      host.native.configureScroll(view, { insetAdjustment: "automatic" });
      const subscription = host.native.observeScroll(view, (metrics) => {
        const current = latest.current;
        if (metrics.dragging && !dragging) current.tracking.onScrollBeginDrag();
        dragging = metrics.dragging;
        current.tracking.onScroll(metrics.y);
        const height = headerRef.current?.getFrame().height;
        if (height !== undefined && height !== headerHeight) {
          headerHeight = height;
          current.tracking.onHeaderLayout(height);
        }
        if (viewport !== metrics.viewportHeight) {
          viewport = metrics.viewportHeight;
          current.tracking.onLayout(viewport);
        }
        if (content !== metrics.contentHeight) {
          content = metrics.contentHeight;
          current.tracking.onContentSizeChange(content);
        }
        const visible = host.native.getVisibleListItems(view, 10);
        const first = visible.find((item) => {
          if (!item.key) return item.index > 0;
          try {
            const [type, key] = JSON.parse(item.key);
            return type === "segment" && plan.segments.some((segment) => segment.key === key);
          } catch {
            return false;
          }
        });
        if (first) {
          let index = first.index - 1;
          if (first.key) {
            try {
              const [, key] = JSON.parse(first.key);
              index = plan.segments.findIndex((segment) => segment.key === key);
            } catch {}
          }
          if (index >= 0) current.onScrollIndexChange?.(index);
          if (current.initialProgress === undefined) current.reveal();
        }
      });
      return () => subscription.remove();
    }, [host.native, plan]);
    const renderers = useMemo(
      () => ({
        header: () => <View ref={headerRef}>{header}</View>,
        segment: ({ item }: { item: ListItem<Rows, "segment"> }) => (
          <View
            key={item.key}
            ref={(view) => {
              if (view)
                host.native.configureAccessibility(view, {
                  identifier: "pages.reader.list:" + JSON.stringify(["segment", item.key]),
                });
            }}
            layout={{ alignSelf: "center", marginBottom: theme.blockGap, width: theme.columnWidth }}
          >
            {item.data.kind === "prose" ? (
              <ProseRun blocks={item.data.blocks} />
            ) : (
              <BlockView block={item.data.block} />
            )}
          </View>
        ),
      }),
      [header, host, theme],
    );
    const restore =
      initialProgress === undefined && initialIndex && initialIndex < plan.segments.length
        ? { type: "segment" as const, key: plan.segments[initialIndex]!.key }
        : undefined;
    return (
      <ReaderNativeProvider value={value}>
        <View ref={container} layout={{ flex: 1 }}>
          <List
            dataSource={source}
            renderers={renderers}
            contentPadding={{ bottom: bottomInset, left: inset, right: inset }}
            anchorItem={restore}
            {...listProps}
          />
        </View>
      </ReaderNativeProvider>
    );
  },
);
