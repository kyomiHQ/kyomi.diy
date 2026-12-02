import { createStackNavigator } from "nitro-ui-navigation";
import { useEffect, useRef } from "react";
import { View } from "nitro-ui-renderer";
import { ToastViewport } from "@ui/toast";
import { prefetchInitialExploreArticles } from "@modules/articles/lib/requests";
import { useBufferedProgressRetry } from "@modules/reader/hooks/use-buffered-progress-retry";
import TabsLayout from "./(tabs)/_layout";
import FolderRoute from "./folders/[folder]";
import SettingsLayout from "./settings/_layout";
import NotFound from "../+not-found";
const Protected = createStackNavigator<{
  HomeTabs: undefined;
  Folder: { folder: string };
  SettingsModal: undefined;
  NotFound: { path?: string };
}>();
export default function AppLayout() {
  const prefetched = useRef(false);
  useBufferedProgressRetry();
  useEffect(() => {
    if (!prefetched.current) {
      prefetched.current = true;
      prefetchInitialExploreArticles();
    }
  }, []);
  return (
    <View layout={{ flex: 1 }}>
      <Protected.Navigator screenOptions={{ headerShown: false }}>
        <Protected.Screen name="HomeTabs" component={TabsLayout} />
        <Protected.Screen
          name="Folder"
          component={FolderRoute}
          options={{ headerShown: true, title: "Folder" }}
        />
        <Protected.Screen
          name="SettingsModal"
          component={SettingsLayout}
          options={{ presentation: "modal" }}
        />
        <Protected.Screen
          name="NotFound"
          component={NotFound}
          options={{ headerShown: true, title: "Not found" }}
        />
      </Protected.Navigator>
      <ToastViewport defaultPosition="topCenter" />
    </View>
  );
}
