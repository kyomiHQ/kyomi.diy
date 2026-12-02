import { IconImage, type IconImageProps } from "./image";
import { mobileColors } from "@/theme/colors";
import image from "./assets/brand/pages.svg";
export type PagesIconProps = Omit<IconImageProps, "image"> & { size?: number; fill?: string };
export function PagesIcon({
  size = 24,
  fill = mobileColors.matcha,
  layout,
  style,
  ...props
}: PagesIconProps) {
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
