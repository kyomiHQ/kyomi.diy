// App-owned semantic options, applied by the actual native platform binding.
export type AccessibilityProps = {
  accessible?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: string;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: "auto" | "yes" | "no" | "no-hide-descendants";
  accessibilityState?: { disabled?: boolean; selected?: boolean; expanded?: boolean };
  accessibilityValue?: { text?: string; min?: number; max?: number; now?: number };
  testID?: string;
};
export function accessibilityOptions(props: AccessibilityProps) {
  return {
    label: props.accessibilityLabel,
    hint: props.accessibilityHint,
    role: props.accessibilityRole,
    hidden:
      props.accessibilityElementsHidden ||
      props.importantForAccessibility === "no-hide-descendants",
    accessible:
      props.accessible ??
      (props.importantForAccessibility === "yes"
        ? true
        : props.importantForAccessibility === "no"
          ? false
          : undefined),
    ...props.accessibilityState,
    valueText: props.accessibilityValue?.text,
    valueMin: props.accessibilityValue?.min,
    valueMax: props.accessibilityValue?.max,
    valueNow: props.accessibilityValue?.now,
    identifier: props.testID,
  };
}
