// Same 23 authored scenes and light/dark gradients, emitted as bundled1x/2x/3x assets by generator.
// Nitro asset import/image/layout: nitro-ui.com/docs/assets, /docs/components/image.
import { useColorScheme } from "nitro-ui-renderer";
import { IconImage, type IconImageProps } from "./image";
import { EMPTY_STATE_ASSETS, type EmptyStateScene } from "./assets/empty-state";
export type { EmptyStateScene };
export type EmptyStateIconProps = Omit<IconImageProps, "image"> & {
  scene: EmptyStateScene;
  size?: number;
};
export function EmptyStateIcon({ scene, size = 176, layout, ...props }: EmptyStateIconProps) {
  const theme = useColorScheme() === "light" ? "light" : "dark";
  return (
    <IconImage
      {...props}
      image={EMPTY_STATE_ASSETS[scene][theme]}
      resizeMode="contain"
      layout={{ width: size, height: size, ...layout }}
    />
  );
}
