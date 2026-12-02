// Existing settings Stack.Toolbar placements port through public native controllers.
// https://nitro-ui.com/docs/native-modules ; renderer ViewController/View public contracts.
import { Android, iOS, type HybridObject } from "nitro-core";
import type { View, ViewController } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/NavigationTraits";
export type PortalSize = { width: number; height: number };
export type HeaderChrome = {
  backButtonMinimal?: boolean;
  shadowHidden?: boolean;
  largeTitle?: boolean;
};
@iOS({ language: "swift", implementation: { className: "HybridNavigationTraits" } })
@Android({ language: "kotlin", implementation: { className: "HybridNavigationTraits" } })
export declare class NavigationTraits extends HybridObject {
  public constructor();
  configureCanvas(controller: ViewController, background: number, scheme: string): void;
  configureHeader(controller: ViewController, options: HeaderChrome): void;
  attachToolbar(
    controller: ViewController,
    view: View,
    placement: string,
    hideSharedBackground: boolean,
  ): ListenerSubscription;
  attachHeaderBackground(
    controller: ViewController,
    view: View,
    topInset: number,
    bleed: number,
    onSizeChanged: (size: PortalSize) => void,
  ): ListenerSubscription;
}
