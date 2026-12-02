import { Platform } from "nitro-ui-core";
import IOS from "./index.ios";
import Android from "./index.android";
export const TabBar = Platform.select({ ios: IOS, android: Android });
export default TabBar;
export type { TabBarProps } from "./lib/types";
