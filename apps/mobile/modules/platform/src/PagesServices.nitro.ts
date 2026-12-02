// App-owned services preserve existing Expo native behavior via documented Nitro bindings.
// https://nitro-ui.com/docs/native-modules
import { Android, iOS, type HybridObject } from "nitro-core";
import type { Label, View } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/PagesServices";
export type NativeAction = {
  id: string;
  title: string;
  destructive?: boolean;
  disabled?: boolean;
  checked?: boolean;
  icon?: string;
  parentId?: string;
};
export type SharedContent = { message?: string; title?: string; url?: string };
export type PickedDocument = { name: string; content: string; size: number };
export type HapticKind =
  | "light"
  | "selection"
  | "success"
  | "warning"
  | "error"
  | "toggle-on"
  | "toggle-off";
@iOS({ language: "swift", implementation: { className: "HybridPagesServices" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesServices" } })
export declare class PagesServices extends HybridObject {
  public constructor();
  alert(title: string, message: string): void;
  confirm(title: string, message: string, destructiveLabel: string): Promise<boolean>;
  choose(title: string, message: string, actions: NativeAction[]): Promise<string | undefined>;
  showMenu(
    view: View,
    actions: NativeAction[],
    onSelect: (id: string) => void,
  ): ListenerSubscription;
  share(content: SharedContent): Promise<void>;
  pickDocument(): Promise<PickedDocument | undefined>;
  haptic(kind: HapticKind): void;
  copyText(text: string): void;
  registerFonts(labels: Label[]): void;
}
