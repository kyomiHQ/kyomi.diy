// Cross-package host registration: nitro-ui-navigation/src/NativeTabsHost.ts (NitroUI 0.2.1).
// Event envelopes and record defaults map the existing TabBarViewProps contract in this module.
import {
  processColor,
  registerView,
  viewPropsSetters,
  type SharedViewProps,
} from "nitro-ui-renderer";
import {
  PagesTabBar,
  type IconRecord,
  type ReaderRecord,
  type SwitcherRecord,
} from "./PagesTabBar.nitro";
import type { TabBarIcon, TabBarReader, TabBarSwitcher, TabBarViewProps } from "./TabBar.types";

type NativeProps = SharedViewProps &
  Pick<
    PagesTabBar,
    | "tabs"
    | "selectedIndex"
    | "switcher"
    | "switcherFolders"
    | "switcherFeeds"
    | "searchIcon"
    | "composerIcon"
    | "composerAddIcon"
    | "composerAddedIcon"
    | "addIcon"
    | "addIconColor"
    | "minimized"
    | "activeTintColor"
    | "searchPlaceholder"
    | "composerKind"
    | "composerFeeds"
    | "composerFolders"
    | "composerStatus"
    | "composerMessage"
    | "reader"
    | "onTabPress"
    | "onSearchActiveChange"
    | "onSearchQueryChange"
    | "onSearchSubmit"
    | "onComposerActiveChange"
    | "onComposerQueryChange"
    | "onComposerSubmit"
    | "onSwitcherFolderAction"
    | "onReaderToolPress"
    | "onReaderFontSizeChange"
  >;
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesTabBar: { view: PagesTabBar; props: NativeProps };
  }
}
const NativeTabBarView = registerView("PagesTabBar", () => new PagesTabBar(), {
  ...viewPropsSetters,
  tabs: (view, value) => {
    view.tabs = value;
  },
  selectedIndex: (view, value) => {
    view.selectedIndex = value;
  },
  switcher: (view, value) => {
    view.switcher = value;
  },
  switcherFolders: (view, value) => {
    view.switcherFolders = value;
  },
  switcherFeeds: (view, value) => {
    view.switcherFeeds = value;
  },
  searchIcon: (view, value) => {
    view.searchIcon = value;
  },
  composerIcon: (view, value) => {
    view.composerIcon = value;
  },
  composerAddIcon: (view, value) => {
    view.composerAddIcon = value;
  },
  composerAddedIcon: (view, value) => {
    view.composerAddedIcon = value;
  },
  addIcon: (view, value) => {
    view.addIcon = value;
  },
  addIconColor: (view, value) => {
    view.addIconColor = value;
  },
  minimized: (view, value) => {
    view.minimized = value;
  },
  activeTintColor: (view, value) => {
    view.activeTintColor = value;
  },
  searchPlaceholder: (view, value) => {
    view.searchPlaceholder = value;
  },
  composerKind: (view, value) => {
    view.composerKind = value;
  },
  composerFeeds: (view, value) => {
    view.composerFeeds = value;
  },
  composerFolders: (view, value) => {
    view.composerFolders = value;
  },
  composerStatus: (view, value) => {
    view.composerStatus = value;
  },
  composerMessage: (view, value) => {
    view.composerMessage = value;
  },
  reader: (view, value) => {
    view.reader = value;
  },
  onTabPress: (view, value) => {
    view.onTabPress = value;
  },
  onSearchActiveChange: (view, value) => {
    view.onSearchActiveChange = value;
  },
  onSearchQueryChange: (view, value) => {
    view.onSearchQueryChange = value;
  },
  onSearchSubmit: (view, value) => {
    view.onSearchSubmit = value;
  },
  onComposerActiveChange: (view, value) => {
    view.onComposerActiveChange = value;
  },
  onComposerQueryChange: (view, value) => {
    view.onComposerQueryChange = value;
  },
  onComposerSubmit: (view, value) => {
    view.onComposerSubmit = value;
  },
  onSwitcherFolderAction: (view, value) => {
    view.onSwitcherFolderAction = value;
  },
  onReaderToolPress: (view, value) => {
    view.onReaderToolPress = value;
  },
  onReaderFontSizeChange: (view, value) => {
    view.onReaderFontSizeChange = value;
  },
});

export function toNativeIcon(icon: TabBarIcon): IconRecord {
  return { ...icon, paths: [...icon.paths] };
}
function toNativeSwitcher(switcher: TabBarSwitcher): SwitcherRecord {
  return {
    ...switcher,
    icon: toNativeIcon(switcher.icon),
    editIcon: toNativeIcon(switcher.editIcon),
    sortIcon: toNativeIcon(switcher.sortIcon),
    reorderIcon: toNativeIcon(switcher.reorderIcon),
    importIcon: toNativeIcon(switcher.importIcon),
    renameIcon: toNativeIcon(switcher.renameIcon),
    deleteIcon: toNativeIcon(switcher.deleteIcon),
    addIcon: toNativeIcon(switcher.addIcon),
  };
}
function toNativeReader(reader: TabBarReader): ReaderRecord {
  return {
    ...reader,
    tools: reader.tools.map((tool) => ({
      ...tool,
      selected: tool.selected ?? false,
      disabled: tool.disabled ?? false,
      icon: toNativeIcon(tool.icon),
      selectedIcon: tool.selectedIcon ? toNativeIcon(tool.selectedIcon) : undefined,
      selectedTint: tool.selectedTint === undefined ? undefined : processColor(tool.selectedTint),
    })),
  };
}

export function TabBarView(props: TabBarViewProps) {
  return (
    <NativeTabBarView
      {...props}
      tabs={props.tabs.map((tab) => ({
        ...tab,
        icon: toNativeIcon(tab.icon),
        selectedIcon: toNativeIcon(tab.selectedIcon),
      }))}
      switcher={props.switcher ? toNativeSwitcher(props.switcher) : undefined}
      switcherFolders={props.switcherFolders ? [...props.switcherFolders] : undefined}
      switcherFeeds={props.switcherFeeds ? [...props.switcherFeeds] : undefined}
      composerFeeds={props.composerFeeds ? [...props.composerFeeds] : undefined}
      composerFolders={props.composerFolders ? [...props.composerFolders] : undefined}
      activeTintColor={
        props.activeTintColor === undefined ? undefined : processColor(props.activeTintColor)
      }
      addIconColor={props.addIconColor === undefined ? undefined : processColor(props.addIconColor)}
      reader={props.reader ? toNativeReader(props.reader) : undefined}
      searchIcon={props.searchIcon ? toNativeIcon(props.searchIcon) : undefined}
      composerIcon={props.composerIcon ? toNativeIcon(props.composerIcon) : undefined}
      composerAddIcon={props.composerAddIcon ? toNativeIcon(props.composerAddIcon) : undefined}
      composerAddedIcon={
        props.composerAddedIcon ? toNativeIcon(props.composerAddedIcon) : undefined
      }
      addIcon={props.addIcon ? toNativeIcon(props.addIcon) : undefined}
      onTabPress={
        props.onTabPress ? (event) => props.onTabPress?.({ nativeEvent: event }) : undefined
      }
      onSearchActiveChange={
        props.onSearchActiveChange
          ? (event) => props.onSearchActiveChange?.({ nativeEvent: event })
          : undefined
      }
      onSearchQueryChange={
        props.onSearchQueryChange
          ? (event) => props.onSearchQueryChange?.({ nativeEvent: event })
          : undefined
      }
      onSearchSubmit={
        props.onSearchSubmit ? (event) => props.onSearchSubmit?.({ nativeEvent: event }) : undefined
      }
      onComposerActiveChange={
        props.onComposerActiveChange
          ? (event) => props.onComposerActiveChange?.({ nativeEvent: event })
          : undefined
      }
      onComposerQueryChange={
        props.onComposerQueryChange
          ? (event) => props.onComposerQueryChange?.({ nativeEvent: event })
          : undefined
      }
      onComposerSubmit={
        props.onComposerSubmit
          ? (event) => props.onComposerSubmit?.({ nativeEvent: event })
          : undefined
      }
      onSwitcherFolderAction={
        props.onSwitcherFolderAction
          ? (event) => {
              const { action } = event;
              if (
                action === "create" ||
                action === "rename" ||
                action === "delete" ||
                action === "reorder" ||
                action === "import"
              ) {
                props.onSwitcherFolderAction?.({ nativeEvent: { ...event, action } });
              }
            }
          : undefined
      }
      onReaderToolPress={
        props.onReaderToolPress
          ? (event) => props.onReaderToolPress?.({ nativeEvent: event })
          : undefined
      }
      onReaderFontSizeChange={
        props.onReaderFontSizeChange
          ? (event) => props.onReaderFontSizeChange?.({ nativeEvent: event })
          : undefined
      }
    />
  );
}
