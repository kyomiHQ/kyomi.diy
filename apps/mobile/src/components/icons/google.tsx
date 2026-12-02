import { IconImage, type IconImageProps } from "./image";
import image from "./assets/brand/google.svg";
export type GoogleIconProps = Omit<IconImageProps, "image"> & { size?: number };
export function GoogleIcon({ size = 20, layout, ...props }: GoogleIconProps) {
  return (
    <IconImage
      {...props}
      image={image}
      resizeMode="contain"
      layout={{ width: size, height: size, ...layout }}
    />
  );
}
