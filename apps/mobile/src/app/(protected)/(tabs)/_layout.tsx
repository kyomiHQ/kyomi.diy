// App-owned tab presentation with the stock core TabRouter: state, events and retained child stacks.
import {
  createNavigatorFactory,
  useNavigationBuilder,
  type DefaultNavigatorOptions,
  type ParamListBase,
  type TypedNavigator,
  type NavigationProp,
} from "@react-navigation/core";
import {
  TabRouter,
  type TabActionHelpers,
  type TabNavigationState,
  type TabRouterOptions,
} from "@react-navigation/routers";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import { TabBar } from "@ui/tab-bar";
import type { TabBarProps } from "@ui/tab-bar/lib/types";
import { TabBarMinimizeProvider } from "@ui/tab-bar/hooks/use-minimize";
import { router } from "@lib/navigation";
import { useComposer } from "@modules/feeds/hooks/use-composer";
import { useSources } from "@modules/feeds/hooks/use-sources";
import InboxLayout from "./(inbox)/_layout";
import ExploreLayout from "./explore/_layout";
type Options = { title?: string };
type Events = { tabPress: { data: undefined; canPreventDefault: true } };
type Props = DefaultNavigatorOptions<
  ParamListBase,
  undefined,
  TabNavigationState<ParamListBase>,
  Options,
  Events,
  NavigationProp<
    ParamListBase,
    string,
    undefined,
    TabNavigationState<ParamListBase>,
    Options,
    Events
  > &
    TabActionHelpers<ParamListBase>
> &
  TabRouterOptions;
function Scene({ focused, children }: { focused: boolean; children: ReactNode }) {
  const view = useRef<ViewRef | null>(null);
  useLayoutEffect(() => {
    view.current?.setHidden(!focused);
  }, [focused]);
  return (
    <View
      ref={view}
      isUserInteractionEnabled={focused}
      layout={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
    >
      {children}
    </View>
  );
}
function TabsNavigator(props: Props) {
  const { state, navigation, descriptors, render } = useNavigationBuilder<
    TabNavigationState<ParamListBase>,
    TabRouterOptions,
    TabActionHelpers<ParamListBase>,
    Options,
    Events
  >(TabRouter, props);
  const parent = navigation.getParent<NavigationProp<ParamListBase>>();
  // A fresh Explore stack has no native Back of its own; let core return to the first tab.
  // At Inbox index leave Back unhandled so Android retains its normal Activity exit behavior.
  useLayoutEffect(() => {
    parent?.setOptions({ onAndroidBackPress: state.index === 0 ? undefined : router.back });
    return () => parent?.setOptions({ onAndroidBackPress: undefined });
  }, [parent, state.index]);
  const [loaded, setLoaded] = useState([state.routes[state.index]!.key]);
  const focusedKey = state.routes[state.index]!.key;
  if (!loaded.includes(focusedKey)) setLoaded([...loaded, focusedKey]);
  const composer = useComposer(),
    sources = useSources();
  return render(
    <View layout={{ flex: 1 }}>
      {state.routes.map((route) =>
        loaded.includes(route.key) || route.key === focusedKey ? (
          <Scene key={route.key} focused={route.key === focusedKey}>
            {descriptors[route.key]!.render()}
          </Scene>
        ) : null,
      )}
      <TabBar
        state={state}
        descriptors={descriptors}
        navigation={navigation as unknown as NonNullable<TabBarProps["navigation"]>}
        composer={composer}
        sources={sources}
      />
    </View>,
  );
}
type Bag = {
  ParamList: ParamListBase;
  NavigatorID: undefined;
  State: TabNavigationState<ParamListBase>;
  ScreenOptions: Options;
  EventMap: Events;
  NavigationList: {
    [name: string]: NavigationProp<
      ParamListBase,
      string,
      undefined,
      TabNavigationState<ParamListBase>,
      Options,
      Events
    > &
      TabActionHelpers<ParamListBase>;
  };
  Navigator: typeof TabsNavigator;
};
const createTabs = createNavigatorFactory(TabsNavigator) as () => TypedNavigator<Bag>;
const Tabs = createTabs();
export default function TabsLayout() {
  return (
    <TabBarMinimizeProvider>
      <Tabs.Navigator initialRouteName="(inbox)" backBehavior="firstRoute">
        <Tabs.Screen name="(inbox)" component={InboxLayout} options={{ title: "My feeds" }} />
        <Tabs.Screen name="explore" component={ExploreLayout} options={{ title: "Explore" }} />
      </Tabs.Navigator>
    </TabBarMinimizeProvider>
  );
}
