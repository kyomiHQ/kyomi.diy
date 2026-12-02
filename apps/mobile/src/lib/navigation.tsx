// Real core navigation, real renderer portals, and root-owned native UINavigationItem/Toolbar bindings.
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  createNavigationContainerRef,
  useNavigation,
  useRoute,
  useFocusEffect,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/core";
import {
  Application,
  RendererContext,
  ViewControllerContext,
  processColor,
  useColorScheme,
  useSafeAreaInsets,
  viewPropsSetters,
} from "nitro-ui-renderer";
import { Pressable } from "@ui/pressable";
import { SymbolView } from "@ui/symbol";
import { ProgressiveBlur, CHROME_BLUR_BLEED } from "@ui/liquid-glass/progressive-blur";
import { nativePlatform } from "@lib/platform";
import type { PagesInteractionView } from "@pages/mobile-platform";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { planPush, planBack, resolveRoute, type Href, type NavigationSnapshot } from "./routes";
export { useFocusEffect };
export const navigationRef = createNavigationContainerRef<ParamListBase>();
function snapshot() {
  return navigationRef.getRootState() as unknown as NavigationSnapshot;
}
export const router = {
  push(href: Href) {
    if (!navigationRef.isReady()) throw new Error("Navigation is not ready");
    const state = snapshot();
    const authenticated = state.routeNames?.includes("HomeTabs") ?? false;
    const route = resolveRoute(href, authenticated);
    // Protected route guards retain the existing unauthenticated anchor instead of exposing hidden screens.
    if (!state.routeNames?.includes(route[0]!.name)) return false;
    navigationRef.dispatch(planPush(state, route));
    return true;
  },
  back() {
    if (navigationRef.isReady()) {
      const action = planBack(snapshot());
      if (action) navigationRef.dispatch(action);
    }
  },
  dismiss() {
    if (navigationRef.isReady()) {
      const action = planBack(snapshot(), true);
      if (action) navigationRef.dispatch(action);
    }
  },
};
/** Cold-start links replace the initial default route instead of adding a duplicate launch screen. */
export function openInitialRoute(href: Href) {
  if (!navigationRef.isReady()) return false;
  const state = snapshot(),
    authenticated = state.routeNames?.includes("HomeTabs") ?? false;
  let route = resolveRoute(href, authenticated);
  if (!state.routeNames?.includes(route[0]!.name)) route = resolveRoute("/", authenticated);
  const action = planPush({ ...state, routes: [], index: 0 }, route);
  navigationRef.resetRoot({
    index: 0,
    routes: [{ name: action.payload.name, params: action.payload.params }],
  });
  return true;
}
export function useLocalSearchParams<T extends object = Record<string, string | undefined>>(): T {
  return (useRoute().params ?? {}) as T;
}
export type ScreenOptions = {
  title?: string;
  headerShown?: boolean;
  contentStyle?: { backgroundColor?: string };
  statusBarStyle?: "dark" | "light";
  headerBackButtonDisplayMode?: "minimal";
  headerShadowVisible?: boolean;
};
function Screen({ options }: { options: ScreenOptions }) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const controller = useContext(ViewControllerContext);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const theme = getMobileSurfaceTheme(scheme);
  const {
    title,
    headerShown,
    contentStyle,
    statusBarStyle,
    headerBackButtonDisplayMode,
    headerShadowVisible,
  } = options;
  useLayoutEffect(() => {
    navigation.setOptions({
      ...(title === undefined ? {} : { title }),
      ...(headerShown === undefined ? {} : { headerShown }),
    });
  }, [navigation, title, headerShown]);
  useLayoutEffect(() => {
    if (controller)
      nativePlatform.configureCanvas(
        controller,
        processColor(contentStyle?.backgroundColor ?? theme.background),
        statusBarStyle === "light" ? "dark" : statusBarStyle === "dark" ? "light" : scheme,
      );
  }, [controller, contentStyle?.backgroundColor, statusBarStyle, scheme, theme.background]);
  // Native back-minimal/shadow options require root's configureHeader binding; no fabricated Nitro props.
  useLayoutEffect(() => {
    if (controller && (headerBackButtonDisplayMode || headerShadowVisible === false))
      nativePlatform.configureHeader(controller, {
        backButtonMinimal: headerBackButtonDisplayMode === "minimal",
        shadowHidden: headerShadowVisible === false,
      });
  }, [controller, headerBackButtonDisplayMode, headerShadowVisible]);
  return null;
}
const Placement = createContext<"left" | "right">("left");
function Toolbar({ placement, children }: { placement: "left" | "right"; children: ReactNode }) {
  return <Placement value={placement}>{children}</Placement>;
}
function Portal({
  children,
  width,
  height,
  hidesSharedBackground = false,
  header = false,
}: {
  children: ReactNode;
  width?: number;
  height?: number;
  hidesSharedBackground?: boolean;
  header?: boolean;
}) {
  const renderer = useContext(RendererContext);
  if (!renderer) throw new Error("Toolbar requires the Nitro renderer");
  const controller = useContext(ViewControllerContext);
  if (!controller) throw new Error("Toolbar requires a native screen");
  const placement = useContext(Placement),
    id = useId(),
    safe = useSafeAreaInsets();
  const [rootView] = useState(() => Application.createView());
  const container = useMemo(() => ({ rootView }), [rootView]);
  useLayoutEffect(() => {
    if (header) {
      const attached = nativePlatform.attachHeaderBackground(
        controller,
        rootView,
        safe.top,
        CHROME_BLUR_BLEED,
        (size) => {
          viewPropsSetters.layout!(rootView, { width: size.width, height: size.height }, undefined);
          renderer.requestPortalLayout(container);
        },
      );
      return () => attached.remove();
    }
    viewPropsSetters.layout!(rootView, { width, height }, undefined);
    rootView.setFrame({ x: 0, y: 0, width: width!, height: height! });
    const attached = nativePlatform.attachToolbar(
      controller,
      rootView,
      placement,
      hidesSharedBackground,
    );
    renderer.requestPortalLayout(container);
    return () => attached.remove();
  }, [
    renderer,
    controller,
    rootView,
    container,
    placement,
    hidesSharedBackground,
    width,
    height,
    header,
    safe.top,
  ]);
  return renderer.createPortal(children, container, id);
}
function ToolbarView({
  children,
  hidesSharedBackground = false,
}: {
  children: ReactNode;
  hidesSharedBackground?: boolean;
}) {
  // Current caller is the existing 200×36 Settings title, with explicit native dimensions.
  return (
    <Portal width={200} height={36} hidesSharedBackground={hidesSharedBackground}>
      {children}
    </Portal>
  );
}
function symbolName(icon: string) {
  return {
    ios: icon,
    android: icon === "xmark" ? "close" : icon === "chevron.left" ? "chevron_left" : "filter_list",
  } as const;
}
type ButtonProps = {
  accessibilityLabel: string;
  icon: string;
  onPress: () => void;
  tintColor: string;
};
function ToolbarButton({ accessibilityLabel, icon, onPress, tintColor }: ButtonProps) {
  return (
    <Portal width={38} height={36}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onPress}
        layout={{ width: 38, height: 36, alignItems: "center", justifyContent: "center" }}
      >
        <SymbolView name={symbolName(icon)} size={18} tintColor={tintColor} />
      </Pressable>
    </Portal>
  );
}
type ActionProps = { children: string; isOn?: boolean; onPress: () => void };
function MenuAction(_props: ActionProps) {
  return null;
}
function ToolbarMenu({
  accessibilityLabel,
  icon,
  tintColor,
  children,
}: {
  accessibilityLabel: string;
  icon: string;
  tintColor: string;
  children: ReactNode;
}) {
  const actions = Children.toArray(children).filter(
    (child): child is ReactElement<ActionProps> =>
      isValidElement<ActionProps>(child) && child.type === MenuAction,
  );
  const nativeMenu = useMemo(
    () =>
      actions.map((child, index) => ({
        id: String(index),
        title: child.props.children,
        checked: child.props.isOn,
      })),
    [actions],
  );
  const anchor = useRef<PagesInteractionView | null>(null);
  const menu = useRef<{ remove(): void } | null>(null);
  useLayoutEffect(
    () => () => {
      menu.current?.remove();
      menu.current = null;
    },
    [nativeMenu],
  );
  const open = () => {
    if (!anchor.current) return;
    menu.current?.remove();
    menu.current = nativePlatform.showMenu(anchor.current, nativeMenu, (id) =>
      actions[Number(id)]?.props.onPress(),
    );
  };
  return (
    <Portal width={38} height={36}>
      <Pressable
        ref={anchor}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={open}
        layout={{ width: 38, height: 36, alignItems: "center", justifyContent: "center" }}
      >
        <SymbolView name={symbolName(icon)} size={18} tintColor={tintColor} />
      </Pressable>
    </Portal>
  );
}
export function SettingsHeaderBackground() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Portal header>
      <ProgressiveBlur direction="top" tint={scheme} layout={{ flex: 1 }} />
    </Portal>
  );
}
export const Stack = {
  Screen,
  Toolbar: Object.assign(Toolbar, {
    View: ToolbarView,
    Button: ToolbarButton,
    Menu: ToolbarMenu,
    MenuAction,
  }),
};
