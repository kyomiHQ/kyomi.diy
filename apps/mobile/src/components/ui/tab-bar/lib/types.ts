import type {
  TabBarComposerFeed,
  TabBarComposerFolder,
  TabBarSwitcherFeed,
  TabBarSwitcherFolder,
} from "../../../../../modules/tab-bar";
export interface TabBarNavigationRoute {
  key: string;
  name: string;
  params?: unknown;
}

export interface TabBarNavigationState {
  index: number;
  routes: TabBarNavigationRoute[];
}

export interface TabBarNavigation {
  emit: (event: unknown) => {
    defaultPrevented: boolean;
  };
  navigate: (name: string, params?: unknown) => void;
}

/** The add composer's state and handlers, owned by a domain and drawn by the native bar. */
export interface TabBarComposerProps {
  readonly kind: "import" | "follow";
  readonly feeds: readonly TabBarComposerFeed[];
  readonly folders: readonly TabBarComposerFolder[];
  readonly status: "idle" | "loading" | "submitting" | "done" | "failed";
  readonly message: string | null;
  readonly onActiveChange: (active: boolean) => void;
  readonly onQueryChange: (query: string) => void;
  readonly onSubmit: (input: { feedId?: string; url: string; folderId?: string }) => void;
}

/** The switcher sheet's folders and the handlers for what is done to them, owned by a domain. */
export interface TabBarSourcesProps {
  readonly folders: readonly TabBarSwitcherFolder[];
  readonly feeds: readonly TabBarSwitcherFeed[];
  readonly onCreateFolder: (name: string) => void;
  readonly onRenameFolder: (folderId: string, name: string) => void;
  readonly onDeleteFolder: (folderId: string) => void;
  /** Opens the screen that imports feeds from an OPML file. */
  readonly onImport: () => void;
  /** The folders' ids in the order the user dropped them in. */
  readonly onReorderFolders: (folderIds: readonly string[]) => void;
}

export interface TabBarProps {
  readonly state?: TabBarNavigationState;
  readonly descriptors?: Record<string, unknown>;
  readonly navigation?: TabBarNavigation;
  readonly onTabChange?: (index: number) => void;
  readonly composer?: TabBarComposerProps;
  readonly sources?: TabBarSourcesProps;
  readonly onSearchQueryChange?: (query: string) => void;
  readonly onSearchSubmit?: (query: string) => void;
  readonly [key: string]: unknown;
}
