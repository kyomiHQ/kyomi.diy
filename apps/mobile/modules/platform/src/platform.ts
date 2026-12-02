// App-owned native capabilities; each method is backed by a generated Nitro binding.
import { AuthServices } from "./AuthServices.nitro";
import { NavigationTraits } from "./NavigationTraits.nitro";
import { PagesViewTraits } from "./PagesViewTraits.nitro";
import { PagesPlatform } from "./PagesPlatform.nitro";
import { PagesServices, type NativeAction } from "./PagesServices.nitro";
import { ScrollTraits } from "./ScrollTraits.nitro";
import type { View } from "nitro-ui-renderer/hybrids";
const credentials = new PagesPlatform();
const services = new PagesServices();
const auth = new AuthServices();
const scroll = new ScrollTraits();
const traits = new PagesViewTraits();
const navigation = new NavigationTraits();
export const protectedCredentials = {
  getCredential: (key: string) => credentials.getCredential(key),
  setCredential: (key: string, value: string) => credentials.setCredential(key, value),
  removeCredential: (key: string) => credentials.removeCredential(key),
};
export type MenuAction = Omit<NativeAction, "parentId"> & { children?: MenuAction[] };
function flattenMenu(actions: MenuAction[], parentId?: string): NativeAction[] {
  return actions.flatMap(({ children, ...action }) => [
    { ...action, parentId },
    ...(children ? flattenMenu(children, action.id) : []),
  ]);
}
export const nativePlatform = {
  configureHeader: (...args: Parameters<NavigationTraits["configureHeader"]>) =>
    navigation.configureHeader(...args),
  configureCanvas: (...args: Parameters<NavigationTraits["configureCanvas"]>) =>
    navigation.configureCanvas(...args),
  attachToolbar: (...args: Parameters<NavigationTraits["attachToolbar"]>) =>
    navigation.attachToolbar(...args),
  attachHeaderBackground: (...args: Parameters<NavigationTraits["attachHeaderBackground"]>) =>
    navigation.attachHeaderBackground(...args),
  configureAccessibility: (
    view: View,
    options: Parameters<PagesViewTraits["configureAccessibility"]>[1],
  ) => traits.configureAccessibility(view, options),
  configureText: (...args: Parameters<PagesViewTraits["configureText"]>) =>
    traits.configureText(...args),
  getDisplayScale: () => traits.getDisplayScale(),
  getFontScale: () => traits.getFontScale(),
  getTextMetricsVersion: () => traits.getTextMetricsVersion(),
  addTextMetricsListener: (callback: () => void) => traits.addTextMetricsListener(callback),
  ...protectedCredentials,
  randomUUID: () => credentials.randomUUID(),
  warmUpBrowser: () => auth.warmUpBrowser(),
  coolDownBrowser: () => auth.coolDownBrowser(),
  isAppActive: () => auth.isAppActive(),
  generatePKCE: () => auth.generatePKCE(),
  alert: (title: string, message: string) => services.alert(title, message),
  confirm: (title: string, message: string, label: string) =>
    services.confirm(title, message, label),
  choose: (title: string, message: string, actions: NativeAction[]) =>
    services.choose(title, message, actions),
  showMenu: (view: View, actions: MenuAction[], onSelect: (id: string) => void) =>
    services.showMenu(view, flattenMenu(actions), onSelect),
  share: (content: Parameters<PagesServices["share"]>[0]) => services.share(content),
  pickDocument: () => services.pickDocument(),
  haptic: (kind: Parameters<PagesServices["haptic"]>[0]) => services.haptic(kind),
  copyText: (text: string) => services.copyText(text),
  registerFonts: (labels: Parameters<PagesServices["registerFonts"]>[0]) =>
    services.registerFonts(labels),
  openURL: (url: string) => auth.openURL(url),
  openAuthSession: (url: string, redirectURL: string) => auth.openAuthSession(url, redirectURL),
  isReduceMotionEnabled: () => auth.isReduceMotionEnabled(),
  addReduceMotionListener: (callback: (enabled: boolean) => void) =>
    auth.addReduceMotionListener(callback),
  addAppStateListener: (callback: (foreground: boolean) => void) =>
    auth.addAppStateListener(callback),
  addOnlineListener: (callback: (online: boolean) => void) => auth.addOnlineListener(callback),
  getVisibleListItems: (...args: Parameters<ScrollTraits["getVisibleListItems"]>) =>
    scroll.getVisibleListItems(...args),
  scrollToListIndex: (...args: Parameters<ScrollTraits["scrollToListIndex"]>) =>
    scroll.scrollToListIndex(...args),
  observeScroll: (view: View, callback: Parameters<ScrollTraits["observeScroll"]>[1]) =>
    scroll.observeScroll(view, callback),
  scrollTo: (view: View, y: number, animated: boolean) => scroll.scrollTo(view, y, animated),
  configureScroll: (view: View, options: Parameters<ScrollTraits["configureScroll"]>[1]) =>
    scroll.configureScroll(view, options),
};
