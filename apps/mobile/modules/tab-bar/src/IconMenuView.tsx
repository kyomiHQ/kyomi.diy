// Native module/view registration: https://nitro-ui.com/docs/native-modules
// The existing UIKit UIButton/UIMenu implementation remains in ios/IconMenuView.swift.
import {
  processColor,
  registerView,
  viewPropsSetters,
  type SharedViewProps,
} from "nitro-ui-renderer";
import { PagesIconMenu } from "./PagesTabBar.nitro";
import { toNativeIcon } from "./TabBarView";
import type { TabBarIcon } from "./TabBar.types";

export type IconMenuItem = { id: string; title: string; checked: boolean; icon: TabBarIcon };
export type IconMenuViewProps = SharedViewProps & {
  items: IconMenuItem[];
  symbol: string;
  tintColor?: string;
  accessibilityLabel?: string;
  onSelect: (event: { nativeEvent: { id: string } }) => void;
};
type NativeProps = SharedViewProps &
  Pick<PagesIconMenu, "items" | "symbol" | "tintColor" | "accessibilityLabel" | "onSelect">;
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesIconMenu: { view: PagesIconMenu; props: NativeProps };
  }
}
const NativeIconMenuView = registerView("PagesIconMenu", () => new PagesIconMenu(), {
  ...viewPropsSetters,
  items: (view, value) => {
    view.items = value;
  },
  symbol: (view, value) => {
    view.symbol = value;
  },
  tintColor: (view, value) => {
    view.tintColor = value;
  },
  accessibilityLabel: (view, value) => {
    view.accessibilityLabel = value;
  },
  onSelect: (view, value) => {
    view.onSelect = value;
  },
});
export function IconMenuView(props: IconMenuViewProps) {
  return (
    <NativeIconMenuView
      {...props}
      items={props.items.map((item) => ({ ...item, icon: toNativeIcon(item.icon) }))}
      tintColor={props.tintColor === undefined ? undefined : processColor(props.tintColor)}
      onSelect={(id) => props.onSelect({ nativeEvent: { id } })}
    />
  );
}
