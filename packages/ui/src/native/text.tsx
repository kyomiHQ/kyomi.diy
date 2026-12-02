// Stock font/layout/color contract: https://nitro-ui.com/docs/components/text
// Native trait application is app-owned because these options are absent from stock0.2.1 TextProps.
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type RefAttributes,
} from "react";
import { Text as NativeText, type TextProps as NativeTextProps } from "nitro-ui-renderer";
import type { Label } from "nitro-ui-renderer/hybrids";
import type { PagesSelectableTextView } from "@pages/mobile-platform";
import { SelectableTextHost } from "./selectable-text-host";
import { nativePlatform } from "@pages/mobile-platform";
import { accessibilityOptions, type AccessibilityProps } from "./accessibility";

export type TextProps = Omit<NativeTextProps, "children"> &
  RefAttributes<Label> &
  AccessibilityProps & {
    children?: string | number | readonly (string | number)[];
    selectable?: boolean;
    tracking?: number;
    tabularNumbers?: boolean;
    allowFontScaling?: boolean;
    maxFontSizeMultiplier?: number;
    minimumScaleFactor?: number;
    allowsTightening?: boolean;
  };
export function Text({
  ref: forwardedRef,
  children,
  selectable = false,
  tracking,
  tabularNumbers,
  allowFontScaling,
  maxFontSizeMultiplier,
  minimumScaleFactor,
  allowsTightening,
  accessible = true,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityElementsHidden,
  importantForAccessibility,
  accessibilityState,
  accessibilityValue,
  testID,
  ...props
}: TextProps) {
  useSyncExternalStore(
    (notify) => {
      const subscription = nativePlatform.addTextMetricsListener(notify);
      return () => subscription.remove();
    },
    () => nativePlatform.getTextMetricsVersion(),
    () => nativePlatform.getTextMetricsVersion(),
  );
  const nativeRef = useRef<Label | null>(null);
  const selectionRef = useRef<PagesSelectableTextView | null>(null);
  const ref = useCallback(
    (value: Label | null) => {
      nativeRef.current = value;
      if (typeof forwardedRef === "function") forwardedRef(value);
      else if (forwardedRef) forwardedRef.current = value;
    },
    [forwardedRef],
  );
  const selectionHostRef = useCallback(
    (value: PagesSelectableTextView | null) => {
      selectionRef.current = value;
      ref(value?.source ?? null);
    },
    [ref],
  );
  // Run after every native label update: HybridLabel.afterUpdate rebuilds attributed text,
  // so applying tracking only at mount would be overwritten by later text/font changes.
  useLayoutEffect(() => {
    const label = nativeRef.current;
    if (!label) return;
    nativePlatform.configureText(label, {
      tracking,
      tabularNumbers,
      allowFontScaling,
      maxFontSizeMultiplier,
      minimumScaleFactor,
      allowsTightening,
    });
    nativePlatform.configureAccessibility(
      selectionRef.current ?? label,
      accessibilityOptions({
        accessible,
        accessibilityLabel,
        accessibilityHint,
        accessibilityRole,
        accessibilityElementsHidden,
        importantForAccessibility,
        accessibilityState,
        accessibilityValue,
        testID,
      }),
    );
    selectionRef.current?.refresh();
  });
  const content =
    children === undefined || typeof children === "string"
      ? children
      : typeof children === "number"
        ? String(children)
        : children.map(String);
  return selectable ? (
    <SelectableTextHost
      {...props}
      ref={selectionHostRef}
      text={
        content === undefined ? props.text : Array.isArray(content) ? content.join("") : content
      }
    />
  ) : (
    <NativeText {...props} ref={ref}>
      {content}
    </NativeText>
  );
}
