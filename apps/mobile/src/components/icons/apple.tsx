import { IconImage, type IconImageProps } from "./image";
import image from "./assets/brand/apple.svg";
export type AppleIconProps = Omit<IconImageProps, "image"> & { size?: number; fill?: string };
export function AppleIcon({
  size = 20,
  fill = "currentColor",
  layout,
  style,
  ...props
}: AppleIconProps) {
  return (
    <IconImage
      {...props}
      image={image}
      resizeMode="contain"
      layout={{ width: size, height: size, ...layout }}
      style={{ tintColor: fill === "currentColor" ? undefined : fill, ...style }}
    />
  );
}
