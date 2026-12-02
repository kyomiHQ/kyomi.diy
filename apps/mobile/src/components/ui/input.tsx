// https://nitro-ui.com/docs/components/text-input and https://nitro-ui.com/docs/native-modules
import { useCallback, useLayoutEffect, useRef, useMemo, type Ref } from "react";
import {
  processColor,
  TextInput,
  type FontAsset,
  type ColorValue,
  type TextInputProps,
  type TextInputRef,
} from "nitro-ui-renderer";
import { Label } from "nitro-ui-renderer/hybrids";
import { InputTraits } from "@pages/mobile-platform";
const traits = new InputTraits();
export type NativeTextInputProps = Omit<TextInputProps, "ref"> & {
  ref?: Ref<TextInputRef>;
  kind: "email" | "otp" | "search";
  accessibilityLabel: string;
  accessibilityHint?: string;
  disabled?: boolean;
  onSubmit?: () => void;
  font?: FontAsset;
  lineHeight?: number;
  fontSize: number;
  color: ColorValue;
  cursorColor?: ColorValue;
  selectionColor?: ColorValue;
  placeholderColor?: ColorValue;
  clearButtonMode?: "never" | "while-editing" | "unless-editing" | "always";
  allowFontScaling?: boolean;
};
export function NativeTextInput({
  kind,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  onSubmit,
  ref,
  font,
  fontSize,
  lineHeight,
  color,
  cursorColor,
  selectionColor,
  placeholderColor,
  clearButtonMode,
  allowFontScaling = true,
  ...props
}: NativeTextInputProps) {
  // Reuse the renderer's release/dev font resolver instead of copying its private font cache.
  const fontProbe = useMemo(() => {
    const label = new Label();
    label.font = font;
    label.fontSize = fontSize;
    label.afterUpdate();
    return label;
  }, [font, fontSize]);
  const committedSubmit = useRef(onSubmit);
  useLayoutEffect(() => {
    committedSubmit.current = onSubmit;
  }, [onSubmit]);
  const attach = useCallback(
    (input: TextInputRef | null) => {
      if (input === null) return;
      const subscription = traits.bind(
        input,
        {
          kind,
          accessibilityLabel,
          accessibilityHint,
          enabled: !disabled,
          fontSize,
          lineHeight,
          color: processColor(color),
          cursorColor: cursorColor === undefined ? undefined : processColor(cursorColor),
          selectionColor: selectionColor === undefined ? undefined : processColor(selectionColor),
          placeholderColor:
            placeholderColor === undefined ? undefined : processColor(placeholderColor),
          clearButtonMode,
          allowFontScaling,
        },
        fontProbe,
        () => committedSubmit.current?.(),
      );
      let clearForwardedRef: (() => void) | undefined;
      if (typeof ref === "function") {
        const cleanup = ref(input);
        clearForwardedRef = typeof cleanup === "function" ? cleanup : () => ref(null);
      } else if (ref) {
        ref.current = input;
        clearForwardedRef = () => {
          ref.current = null;
        };
      }
      return () => {
        subscription.remove();
        clearForwardedRef?.();
      };
    },
    [
      kind,
      accessibilityLabel,
      accessibilityHint,
      disabled,
      ref,
      fontProbe,
      fontSize,
      lineHeight,
      color,
      cursorColor,
      selectionColor,
      placeholderColor,
      clearButtonMode,
      props.placeholder,
      allowFontScaling,
    ],
  );
  return <TextInput {...props} ref={attach} />;
}
