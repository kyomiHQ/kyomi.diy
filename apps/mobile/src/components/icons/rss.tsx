import { RssNativeIcon } from "@pages/ui/icons/blode-native";
import { BlodeIcon, type BlodeIconProps } from "./blode";

export type RssIconProps = Omit<BlodeIconProps, "icon">;

export function RssIcon(props: RssIconProps) {
  return <BlodeIcon icon={RssNativeIcon} {...props} />;
}
