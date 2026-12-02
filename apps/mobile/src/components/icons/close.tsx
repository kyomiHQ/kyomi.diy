import { Platform } from "nitro-ui-core";
import { XNativeIcon } from "@pages/ui/icons/blode-native";
import { BlodeIcon, type BlodeIconProps } from "./blode";
import { CloseIcon as IOSCloseIcon } from "./close.ios";
export type CloseIconProps = Omit<BlodeIconProps, "icon">;
function AndroidCloseIcon(props: CloseIconProps) {
  return <BlodeIcon icon={XNativeIcon} {...props} />;
}
// Nitro bundles are neutral; preserve the old Metro .ios resolution explicitly.
export const CloseIcon = Platform.select({ ios: IOSCloseIcon, android: AndroidCloseIcon });
