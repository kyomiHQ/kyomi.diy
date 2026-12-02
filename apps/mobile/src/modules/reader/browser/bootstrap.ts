// App-owned boundary preserving current DOM callbacks and matchContents sizing.
export const READER_BOOTSTRAP = String.raw`
(() => {
  const send = (event) => {
    if (window !== window.top) return;
    const data = JSON.stringify({ documentId: snapshot.document?.id, ...event });
    if (window.webkit?.messageHandlers?.pagesReader) {
      window.webkit.messageHandlers.pagesReader.postMessage(data);
    } else if (window.PagesReaderBridge) {
      window.PagesReaderBridge.postMessage(data);
    }
  };
  Object.defineProperty(window, '__pagesReaderSend', { value: send });
  let snapshot = {};
  Object.defineProperty(window, '__pagesReaderSnapshot', { value: () => snapshot });
  Object.defineProperty(window, '__pagesReaderReceive', {
    value(kind, json) {
      if (kind !== 'document' && kind !== 'settings') return;
      const value = JSON.parse(json);
      snapshot = { ...snapshot, [kind]: value };
      window.dispatchEvent(new CustomEvent('pages-reader-state', { detail: { kind, value } }));
    }
  });
  let previousHeight = 0;
  const measure = () => {
    const height = Math.ceil(document.body.getBoundingClientRect().height);
    if (height > 0 && height !== previousHeight) {
      previousHeight = height;
      send({ type: 'height', height });
    }
  };
  const observe = () => {
    new ResizeObserver(measure).observe(document.body);
    measure();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe, { once: true });
  else observe();
})();`;
