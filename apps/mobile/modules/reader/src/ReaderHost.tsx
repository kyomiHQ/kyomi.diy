// Registration: nitro-ui-navigation/src/NativeTabsHost.ts (pinned 0.2.1).
import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import { ReaderView } from "./ReaderView.nitro";
export type ReaderHostProps = SharedViewProps &
  Pick<
    ReaderView,
    "documentHtml" | "documentJson" | "stateJson" | "scrollEnabled" | "isReaderRoot" | "onMessage"
  >;
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesReader: { view: ReaderView; props: ReaderHostProps };
  }
}
export const ReaderHost = registerView("PagesReader", () => new ReaderView(), {
  ...viewPropsSetters,
  documentHtml: (view, html) => {
    view.documentHtml = html;
  },
  documentJson: (view, document) => {
    view.documentJson = document;
  },
  stateJson: (view, state) => {
    view.stateJson = state;
  },
  scrollEnabled: (view, scroll) => {
    view.scrollEnabled = scroll;
  },
  isReaderRoot: (view, root) => {
    view.isReaderRoot = root;
  },
  onMessage: (view, callback) => {
    view.onMessage = callback;
  },
});
