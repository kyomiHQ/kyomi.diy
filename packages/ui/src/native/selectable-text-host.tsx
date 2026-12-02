// App-owned selection view, using stock Label as the font/attributed-text resolver only.
// Native view owns intrinsic measurement through public NitroLayout C ABI; donor is never mounted.
// Only the stock Text tag consumes string children; this custom view receives the text property.
// https://github.com/margelo/nitro-ui/blob/1ff4958c465bd6f33d941ce4bd6367f1fd9ff407/packages/nitro-ui-renderer/src/NitroRendererHostConfig.ts#L74-L79
import { registerView, viewPropsSetters, processColor, type TextProps } from "nitro-ui-renderer";
import { Label } from "nitro-ui-renderer/hybrids";
import { PagesSelectableTextView } from "@pages/mobile-platform";
function label(view: PagesSelectableTextView): Label {
  const source = view.source;
  if (!source) throw new Error("Selectable text has no font resolver");
  return source;
}
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesSelectableTextView: { view: PagesSelectableTextView; props: Omit<TextProps, "children"> };
  }
}
export const SelectableTextHost = registerView(
  "PagesSelectableTextView",
  () => {
    const view = new PagesSelectableTextView();
    view.source = new Label();
    return view;
  },
  {
    ...viewPropsSetters,
    text: (view, value) => {
      label(view).text = value;
    },
    color: (view, value) => {
      label(view).color = value === undefined ? 0x000000ff : processColor(value);
    },
    font: (view, value) => {
      label(view).font = value;
    },
    fontSize: (view, value) => {
      label(view).fontSize = value ?? 17;
    },
    fontWeight: (view, value) => {
      label(view).fontWeight = value ?? "regular";
    },
    lineHeight: (view, value) => {
      label(view).lineHeight = value;
    },
    textAlign: (view, value) => {
      label(view).textAlign = value;
    },
    numberOfLines: (view, value) => {
      label(view).numberOfLines = value ?? 0;
    },
    ellipsizeMode: (view, value) => {
      label(view).ellipsizeMode = value ?? "tail";
    },
  },
);
