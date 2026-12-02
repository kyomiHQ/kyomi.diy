import { SymbolView } from "../ui/symbol";
import type { BlodeIconProps } from "./blode";
export type CloseIconProps = Omit<BlodeIconProps, "icon">;
export function CloseIcon({ color, size = 20, layout, style, ...props }: CloseIconProps) {
  return (
    <SymbolView
      {...props}
      accessibilityElementsHidden
      name="xmark"
      size={size}
      tintColor={color === "currentColor" ? undefined : color}
      weight="regular"
      layout={layout}
      style={style}
    />
  );
}
