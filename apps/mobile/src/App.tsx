// Startup ordering follows the existing app/_layout: restore theme, fonts/session adoption, then providers/screens.
import { useEffect, useState } from "react";
import { NavigationContainer, createStackNavigator } from "nitro-ui-navigation";
import { View, useColorScheme, useRootContext, processColor } from "nitro-ui-renderer";
import { Platform } from "nitro-ui-core";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { AppLinks } from "@pages/mobile-platform";
import type { NativeAuthImages } from "@modules/auth/native-screens";
import { useSessionGate } from "@modules/auth/hooks/use-session-gate";
import { persister, queryClient } from "@lib/query/client";
import { registerMobileFonts } from "@/theme/fonts";
import { restoreThemeMode } from "@/theme/mode";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { nativePlatform } from "@lib/platform";
import { navigationRef } from "@lib/navigation";
import { enqueueIncomingURL, navigationDidChange } from "@lib/incoming-links";
import IndexScreen from "./app/index";
import EmailScreen from "./app/(auth)/email";
import ProtectedLayout from "./app/(protected)/_layout";
import NotFound from "./app/+not-found";
import { loadNativeAuthImages } from "@modules/auth/native-images";
restoreThemeMode();
const links = new AppLinks();
const Auth = createStackNavigator<{
  Init: undefined;
  Email: undefined;
  NotFound: { path?: string };
}>();
// Pure old React Navigation DefaultTheme/DarkTheme color records, without the RN Platform font helper.
const navigationFonts = Platform.select({
  ios: {
    regular: { fontFamily: "System", fontWeight: "400" },
    medium: { fontFamily: "System", fontWeight: "500" },
    bold: { fontFamily: "System", fontWeight: "600" },
    heavy: { fontFamily: "System", fontWeight: "700" },
  },
  android: {
    regular: { fontFamily: "sans-serif", fontWeight: "normal" },
    medium: { fontFamily: "sans-serif-medium", fontWeight: "normal" },
    bold: { fontFamily: "sans-serif", fontWeight: "600" },
    heavy: { fontFamily: "sans-serif", fontWeight: "700" },
  },
} as const);
const navigationThemes = {
  light: {
    dark: false,
    fonts: navigationFonts,
    colors: {
      primary: "rgb(0, 122, 255)",
      background: "rgb(242, 242, 242)",
      card: "rgb(255, 255, 255)",
      text: "rgb(28, 28, 30)",
      border: "rgb(216, 216, 216)",
      notification: "rgb(255, 59, 48)",
    },
  },
  dark: {
    dark: true,
    fonts: navigationFonts,
    colors: {
      primary: "rgb(10, 132, 255)",
      background: "rgb(1, 1, 1)",
      card: "rgb(18, 18, 18)",
      text: "rgb(229, 229, 231)",
      border: "rgb(39, 39, 41)",
      notification: "rgb(255, 69, 58)",
    },
  },
};
export function App({ onReady }: { onReady?: () => void }) {
  const { isAuthenticated, isPending } = useSessionGate();
  const [images, setImages] = useState<NativeAuthImages | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const controller = useRootContext(),
    theme = getMobileSurfaceTheme(scheme);
  useEffect(() => {
    const initial = links.getInitialURL();
    if (initial) enqueueIncomingURL(initial, true);
    const subscription = links.addURLListener((url) => enqueueIncomingURL(url));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    let active = true;
    try {
      registerMobileFonts();
    } catch (error) {
      setFailure(error);
      return;
    }
    void loadNativeAuthImages().then(
      (images) => {
        if (active) setImages(images);
      },
      (error) => {
        if (active) setFailure(error);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  useEffect(
    () => nativePlatform.configureCanvas(controller, processColor(theme.background), scheme),
    [controller, theme.background, scheme],
  );
  if (failure) throw failure;
  if (!images || isPending) return null;
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
      <View layout={{ flex: 1 }} style={{ background: theme.background }}>
        <NavigationContainer
          key={isAuthenticated ? "protected" : "auth"}
          ref={navigationRef}
          theme={navigationThemes[scheme]}
          onReady={() => {
            navigationDidChange();
            onReady?.();
          }}
          onStateChange={navigationDidChange}
        >
          {isAuthenticated ? (
            <ProtectedLayout />
          ) : (
            <Auth.Navigator screenOptions={{ headerShown: false }}>
              <Auth.Screen name="Init">{() => <IndexScreen images={images} />}</Auth.Screen>
              {Platform.OS === "ios" ? (
                <Auth.Screen name="Email" options={{ presentation: "modal", headerShown: false }}>
                  {() => <EmailScreen images={images} />}
                </Auth.Screen>
              ) : null}
              <Auth.Screen
                name="NotFound"
                component={NotFound}
                options={{ headerShown: true, title: "Not found" }}
              />
            </Auth.Navigator>
          )}
        </NavigationContainer>
      </View>
    </PersistQueryClientProvider>
  );
}
