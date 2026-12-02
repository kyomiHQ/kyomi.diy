// Sources: https://nitro-ui.com/docs/native-modules and pinned NitroUI TextInput.nitro.ts.
// Retain the stock native editor's IME/selection/validation implementation.
import { Android, iOS, type HybridObject } from "nitro-core";
import type { TextInput, Label } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/InputTraits";
export interface InputOptions {
  kind: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
  enabled: boolean;
  lineHeight?: number;
  fontSize: number;
  color: number;
  cursorColor?: number;
  selectionColor?: number;
  placeholderColor?: number;
  clearButtonMode?: string;
  allowFontScaling: boolean;
}
@iOS({ language: "swift", implementation: { className: "HybridInputTraits" } })
@Android({ language: "kotlin", implementation: { className: "HybridInputTraits" } })
export declare class InputTraits extends HybridObject {
  public constructor();
  bind(
    input: TextInput,
    options: InputOptions,
    fontProbe: Label,
    onSubmit?: () => void,
  ): ListenerSubscription;
}
