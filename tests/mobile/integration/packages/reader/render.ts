import { JSDOM } from "jsdom";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  nativeRecords,
  installReaderNativeConstructors,
  readerNativeServices,
  richRecords,
  dispatchRichAction,
  nativeMeasurementReply,
} from "../../lib/native-reader-boundary";
import "../../lib/native-boundaries";
installReaderNativeConstructors();
export {
  nativeRecords,
  readerNativeServices,
  richRecords,
  dispatchRichAction,
  nativeMeasurementReply,
};
/** Commit real React components/effects; only native constructor/host boundaries are recorded. */
export function html(node: ReactNode): string {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>');
  const keys = ["window", "document", "navigator"] as const;
  const saved = keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  const oldAct = (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
  for (const key of keys)
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: dom.window[key],
    });
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  nativeRecords.length = 0;
  nativeMeasurementReply.calls.length = 0;
  const container = dom.window.document.getElementById("root")!;
  const root = createRoot(container);
  try {
    act(() => root.render(node));
    return container.innerHTML;
  } finally {
    act(() => root.unmount());
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = oldAct;
    dom.window.close();
  }
}
