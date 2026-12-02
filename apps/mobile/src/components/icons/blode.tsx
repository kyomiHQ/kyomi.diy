import { IconImage, type IconImageProps } from "./image";
import { BLODE_STROKE_WIDTH, type BlodeNativeIcon } from "@pages/ui/icons/blode-native";
import { getBlodeAsset } from "./assets/blode";
export type BlodeIconProps = Omit<IconImageProps, "image" | "children"> & {
  color?: string;
  icon: BlodeNativeIcon;
  size?: number;
  strokeWidth?: number;
};
/** Same shared path data, compiled as Nitro-supported SVG assets and tinted natively. */
export function BlodeIcon({
  color = "currentColor",
  icon,
  size = 20,
  strokeWidth = BLODE_STROKE_WIDTH,
  layout,
  style,
  ...props
}: BlodeIconProps) {
  if (strokeWidth !== BLODE_STROKE_WIDTH)
    throw new Error("Generate a matching SVG asset before using a custom Blode stroke width.");
  return (
    <IconImage
      {...props}
      image={getBlodeAsset(icon)}
      resizeMode="contain"
      isUserInteractionEnabled={false}
      layout={{ width: size, height: size, ...layout }}
      style={{ tintColor: color === "currentColor" ? undefined : color, ...style }}
    />
  );
}
