// Read the same Swift geometry constants through generated Nitro static getters.
import { PagesTabBar } from "./PagesTabBar.nitro";
import type { TabBarMetrics } from "./TabBar.types";
export const tabBarMetrics: TabBarMetrics = {
  get containerHeight() {
    return PagesTabBar.containerHeight;
  },
  get edgeInset() {
    return PagesTabBar.edgeInset;
  },
  get keyboardGap() {
    return PagesTabBar.keyboardGap;
  },
};
