// Native binding pattern: https://nitro-ui.com/docs/native-modules
// Cross-package native views: nitro-ui-navigation/src/specs/NavigationTabs.nitro.ts (0.2.1).
import { iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";
export * from "#nitro/PagesTabBar";
export * from "#nitro/PagesIconMenu";

export interface IconPathRecord {
  d: string;
  fillRule?: string;
  strokeWidth?: number;
}

export interface IconRecord {
  viewBox: string;
  rotation?: number;
  paths: IconPathRecord[];
}

export interface TabItemRecord {
  key: string;
  label: string;
  icon: IconRecord;
  selectedIcon: IconRecord;
}

export interface SwitcherRecord {
  title: string;
  label: string;
  hint: string;
  icon: IconRecord;
  editIcon: IconRecord;
  sortIcon: IconRecord;
  reorderIcon: IconRecord;
  importIcon: IconRecord;
  renameIcon: IconRecord;
  deleteIcon: IconRecord;
  addIcon: IconRecord;
}

export interface SwitcherFolderRecord {
  id: string;
  name: string;
  feedCount: number;
  createdAt: string;
}

export interface SwitcherFeedRecord {
  id: string;
  folderId: string;
  title: string;
  faviconUrl?: string;
}

export interface ComposerFeedRecord {
  id: string;
  feedId?: string;
  url: string;
  title: string;
  detail?: string;
  faviconUrl?: string;
  isSubscribed: boolean;
}

export interface ComposerFolderRecord {
  id: string;
  name: string;
}

export interface ReaderToolRecord {
  key: string;
  label: string;
  icon: IconRecord;
  selectedIcon?: IconRecord;
  selected: boolean;
  selectedTint?: number;
  disabled: boolean;
}

export interface ReaderRecord {
  tools: ReaderToolRecord[];
  fontSize: number;
  minFontSize: number;
  maxFontSize: number;
  fontSizeLabel: string;
  shareUrl?: string;
}

export interface IconMenuItemRecord {
  id: string;
  title: string;
  checked: boolean;
  icon: IconRecord;
}

export interface TabPressEvent {
  index: number;
}
export interface SearchActiveChangeEvent {
  active: boolean;
}
export interface SearchQueryChangeEvent {
  query: string;
}
export interface SearchSubmitEvent {
  query: string;
}
export interface ComposerActiveChangeEvent {
  active: boolean;
}
export interface ComposerQueryChangeEvent {
  query: string;
}
export interface ComposerSubmitEvent {
  feedId: string;
  url: string;
  folderId: string;
}
export interface SwitcherFolderActionEvent {
  action: string;
  folderId: string;
  name: string;
}
export interface ReaderToolPressEvent {
  key: string;
}
export interface ReaderFontSizeChangeEvent {
  size: number;
  committed: boolean;
}

@iOS({ language: "swift", implementation: { className: "HybridPagesTabBar" } })
export declare class PagesTabBar extends View {
  static readonly containerHeight: number;
  static readonly edgeInset: number;
  static readonly keyboardGap: number;
  public constructor();
  tabs: TabItemRecord[];
  selectedIndex: number;
  switcher?: SwitcherRecord;
  switcherFolders?: SwitcherFolderRecord[];
  switcherFeeds?: SwitcherFeedRecord[];
  searchIcon?: IconRecord;
  composerIcon?: IconRecord;
  composerAddIcon?: IconRecord;
  composerAddedIcon?: IconRecord;
  addIcon?: IconRecord;
  addIconColor?: number;
  minimized?: boolean;
  activeTintColor?: number;
  searchPlaceholder?: string;
  composerKind?: string;
  composerFeeds?: ComposerFeedRecord[];
  composerFolders?: ComposerFolderRecord[];
  composerStatus?: string;
  composerMessage?: string;
  reader?: ReaderRecord;
  onTabPress?: (event: TabPressEvent) => void;
  onSearchActiveChange?: (event: SearchActiveChangeEvent) => void;
  onSearchQueryChange?: (event: SearchQueryChangeEvent) => void;
  onSearchSubmit?: (event: SearchSubmitEvent) => void;
  onComposerActiveChange?: (event: ComposerActiveChangeEvent) => void;
  onComposerQueryChange?: (event: ComposerQueryChangeEvent) => void;
  onComposerSubmit?: (event: ComposerSubmitEvent) => void;
  onSwitcherFolderAction?: (event: SwitcherFolderActionEvent) => void;
  onReaderToolPress?: (event: ReaderToolPressEvent) => void;
  onReaderFontSizeChange?: (event: ReaderFontSizeChangeEvent) => void;
}

@iOS({ language: "swift", implementation: { className: "HybridPagesIconMenu" } })
export declare class PagesIconMenu extends View {
  public constructor();
  items: IconMenuItemRecord[];
  symbol?: string;
  tintColor?: number;
  accessibilityLabel?: string;
  onSelect?: (id: string) => void;
}
