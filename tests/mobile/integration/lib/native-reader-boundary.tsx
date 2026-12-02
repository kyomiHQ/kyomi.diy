// Only actual native constructors/registerView are doubled. The real reader components, run encoder,
// pressable adapter and accessibilityOptions execute. No RN props are translated onto Nitro hosts.
import { mock } from "bun:test";
import { resolve } from "node:path";
import { createElement, useState, useImperativeHandle, type ReactNode, type Ref } from "react";
import { processColor } from "../../../../apps/mobile/node_modules/nitro-ui-renderer/src/ColorValue";
import { createListDataSource } from "../../../../apps/mobile/node_modules/nitro-ui-renderer/src/components/List/ListDataSource";
import type { ListProps } from "nitro-ui-renderer";
import type { ReaderRichText } from "../../../../packages/reader/src/native/specs/ReaderRichText.nitro";
import type { ReaderNativeServices } from "../../../../packages/reader/src/native/document/context";
export type NativeRecord = {
  id: number;
  kind: string;
  view: TestView;
  accessibility?: Parameters<ReaderNativeServices["configureAccessibility"]>[1];
};
let next = 0;
export const nativeRecords: NativeRecord[] = [];
// Explicit native reply fixture proves JS forwards encoded content and consumes measured width.
// It does not approximate font metrics or claim actual native measurement.
export const nativeMeasurementReply = { width: 420, calls: [] as string[] };
export class TestView {
  readonly record: NativeRecord;
  [key: string]: unknown;
  constructor(kind = "View") {
    this.record = { id: next++, kind, view: this };
    nativeRecords.push(this.record);
  }
}
export class TestInteraction extends TestView {
  constructor() {
    super("PagesInteractionView");
  }
}
export class TestLabel {
  font?: unknown;
  text = "";
  fontSize = 17;
  color = 0;
  lineHeight = 0;
  fontWeight = "regular";
  textAlign?: string;
}
export class TestRichText
  extends TestView
  implements
    Pick<
      ReaderRichText,
      | "runsJson"
      | "selectable"
      | "fontScale"
      | "maximumFontScale"
      | "numberOfLines"
      | "refresh"
      | "measureHeight"
      | "measureWidth"
    >
{
  runsJson = "[]";
  selectable = false;
  fontScale = 1;
  maximumFontScale = 2;
  numberOfLines = 0;
  constructor() {
    super("ReaderRichText");
  }
  refresh() {
    this.refreshed = true;
  }
  measureWidth(): number {
    nativeMeasurementReply.calls.push(this.runsJson);
    return nativeMeasurementReply.width;
  }
  measureHeight(_width: number): number {
    throw new Error(
      "Native text measurement requires the actual platform; not exercised by these fixtures",
    );
  }
  dispose() {
    this.disposed = true;
  }
}
function registered(
  kind: string,
  construct: (props: Record<string, unknown>) => TestView,
  setters: Record<string, ((view: TestView, value: unknown) => void) | undefined> = {},
) {
  return function Host({
    ref,
    children,
    ...props
  }: Record<string, unknown> & { ref?: Ref<TestView>; children?: ReactNode }) {
    const [view] = useState(() => construct(props));
    for (const [key, value] of Object.entries(props)) {
      if (setters[key]) setters[key]!(view, value);
      else view[key] = value;
    }
    useImperativeHandle(ref, () => view, [view]);
    const text =
      kind === "ReaderRichText"
        ? (JSON.parse(String(view.runsJson)) as { text: string }[]).map((run) => run.text).join("")
        : undefined;
    return createElement("div", { "data-native-id": view.record.id }, children ?? text);
  };
}
const View = registered("View", () => new TestView());
function List(_props: ListProps<Record<string, unknown>>): never {
  throw new Error("Native virtualized list rendering is outside these block fixtures");
}

export const configureAccessibility: ReaderNativeServices["configureAccessibility"] = (
  view,
  options,
) => {
  (view as unknown as TestView).record.accessibility = { ...options };
};
export const readerNativeServices: ReaderNativeServices = {
  configureAccessibility,
  observeScroll() {
    throw new Error("Native scroll delivery is not exercised by these block fixtures");
  },
  scrollTo() {
    throw new Error("Native scrolling is not exercised by these block fixtures");
  },
  getVisibleListItems() {
    throw new Error("Native recycling is not exercised by these block fixtures");
  },
  scrollToListIndex() {
    throw new Error("Native index scrolling is not exercised by these block fixtures");
  },
  configureScroll() {
    throw new Error("Native scrolling configuration is not exercised by these block fixtures");
  },
};
export const rendererBoundary = {
  Appearance: { setColorScheme: (_scheme: "auto" | "dark" | "light") => {} },
  View,
  ScrollView: registered("ScrollView", () => new TestView("ScrollView")),
  ScrollViewContent: View,
  Image: registered("Image", () => new TestView("Image")),
  List,
  createListDataSource,
  processColor,
  registerView: registered,
  viewPropsSetters: {},
  GestureRecognizerState: { Began: 1 },
  LongPressGestureRecognizer: class {
    minimumPressDuration = 0;
    onLongPress?: unknown;
  },
};
export function installReaderNativeConstructors() {
  const root = resolve(import.meta.dir, "../../../../packages/reader/src/native");
  mock.module("nitro-ui-renderer/hybrids", () => ({
    Label: TestLabel,
    ImageLoader: class {
      constructor(read: () => Promise<ArrayBuffer>) {
        this.read = read;
      }
      read: () => Promise<ArrayBuffer>;
    },
  }));
  mock.module(resolve(root, "specs/ReaderRichText.nitro.ts"), () => ({
    ReaderRichText: TestRichText,
  }));
  mock.module(resolve(root, "specs/ReaderMotion.nitro.ts"), () => ({
    ReaderMotion: class {
      animate() {
        return { remove() {} };
      }
    },
  }));
  for (const icon of ["copy", "check"])
    mock.module(resolve(root, `document/assets/${icon}.svg`), () => ({
      default: { fixtureAsset: icon },
    }));
}
export type EncodedRun = {
  text: string;
  source: number;
  action?: string;
  accessibilityLabel?: string;
  attachment?: { svg: string; label: string };
};
export function richRecords() {
  return nativeRecords
    .filter((record) => record.kind === "ReaderRichText")
    .map((record) => ({
      ...record,
      runs: JSON.parse(String(record.view.runsJson)) as EncodedRun[],
      selectable: record.view.selectable,
    }));
}

export function dispatchRichAction(
  record: ReturnType<typeof richRecords>[number],
  action: string,
  longPress = false,
) {
  const callback = record.view.onAction as ReaderRichText["onAction"];
  if (!callback) throw new Error("Rich text action callback is absent");
  callback(action, longPress);
}
