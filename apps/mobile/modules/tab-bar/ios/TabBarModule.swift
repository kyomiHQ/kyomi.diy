// Preserves TabBarModule.swift model conversions; only Expo registration is replaced.
// Source pattern: https://nitro-ui.com/docs/native-modules and NitroUINavigation/HybridNavigationTabs.swift.
import Foundation
import UIKit
import SwiftUI
import NitroModules
import NitroUIRenderer

func pagesColor(_ value: Double) -> UIColor? {
  guard let packed = UInt32(exactly: value) else { return nil }
  return UIColor(red: CGFloat((packed >> 24) & 255) / 255,
                 green: CGFloat((packed >> 16) & 255) / 255,
                 blue: CGFloat((packed >> 8) & 255) / 255,
                 alpha: CGFloat(packed & 255) / 255)
}

extension IconRecord {  /// Clockwise rotation in degrees.

  var icon: TabBarIcon {
    TabBarIcon(viewBox: viewBox, rotation: rotation ?? 0, paths: paths.map { (d: $0.d, evenOdd: $0.fillRule == "evenodd", strokeWidth: $0.strokeWidth.map { CGFloat($0) }) })
  }

}

extension TabItemRecord {
  var item: TabBarItem {
    TabBarItem(id: key, label: label, icon: icon.icon, selectedIcon: selectedIcon.icon)
  }

}

extension SwitcherRecord {
  var switcher: TabBarSwitcher {
    TabBarSwitcher(
      title: title, label: label, hint: hint, icon: icon.icon,
      editIcon: editIcon.icon, sortIcon: sortIcon.icon, reorderIcon: reorderIcon.icon,
      importIcon: importIcon.icon, renameIcon: renameIcon.icon, deleteIcon: deleteIcon.icon, addIcon: addIcon.icon
    )
  }

}

extension SwitcherFolderRecord {
  var folder: SwitcherFolder {
    SwitcherFolder(id: id, name: name, feedCount: Int(feedCount), createdAt: Self.date(createdAt))
  }

  /// Instants arrive as ISO 8601, with or without fractional seconds.
  private static func date(_ value: String) -> Date {
    let plain = ISO8601DateFormatter()
    let fractional = ISO8601DateFormatter()
    fractional.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return fractional.date(from: value) ?? plain.date(from: value) ?? .distantPast
  }

}

extension SwitcherFeedRecord {
  var feed: SwitcherFeed {
    SwitcherFeed(id: id, folderID: folderId, title: title, faviconURL: faviconUrl.flatMap(URL.init(string:)))
  }

}

extension ComposerFeedRecord {
  var feed: ComposerFeed {
    ComposerFeed(
      id: id, feedID: feedId, url: url, title: title, detail: detail,
      faviconURL: faviconUrl.flatMap(URL.init(string:)), isSubscribed: isSubscribed
    )
  }

}

extension ComposerFolderRecord {
  var folder: ComposerFolder { ComposerFolder(id: id, name: name) }

}

extension ReaderToolRecord {
  var tool: ReaderTool {
    ReaderTool(
      id: key, label: label, icon: icon.icon, selectedIcon: (selectedIcon ?? icon).icon,
      isSelected: selected, isEnabled: !disabled,
      selectedTint: selectedTint.flatMap { pagesColor($0).map { Color(uiColor: $0) } }
    )
  }

}

extension ReaderRecord {
  var state: ReaderState {
    // A degenerate range would crash the slider; fall back to a single step above the minimum.
    let upper = max(maxFontSize, minFontSize + 1)
    return ReaderState(
      tools: tools.map(\.tool), fontSize: fontSize, fontRange: minFontSize...upper, fontLabel: fontSizeLabel,
      shareURL: shareUrl
    )
  }

}

// Bare NitroUI invokes native view setters synchronously on the main thread.
// Keep the existing @MainActor SwiftUI model isolated without an asynchronous dispatch hop.
final class HybridPagesTabBar: HybridPagesTabBarSpec {
  static var containerHeight: Double { Double(TabBarMetrics.containerHeight) }
  static var edgeInset: Double { Double(TabBarMetrics.edgeInset) }
  static var keyboardGap: Double { Double(TabBarMetrics.keyboardGap) }
  typealias AllowedChildrenType = Never
  let view = TabBarView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  private var _tabs: [TabItemRecord] = []
  var tabs: [TabItemRecord] {
    get { _tabs }
    set { MainActor.assumeIsolated { _tabs = newValue; view.model.tabs = newValue.map(\.item) } }
  }
  private var _selectedIndex: Double = 0
  var selectedIndex: Double {
    get { _selectedIndex }
    set { MainActor.assumeIsolated { _selectedIndex = newValue; view.model.selectedIndex = Int(newValue) } }
  }
  private var _switcher: SwitcherRecord? = nil
  var switcher: SwitcherRecord? {
    get { _switcher }
    set { MainActor.assumeIsolated { _switcher = newValue; view.model.switcher = newValue?.switcher } }
  }
  private var _switcherFolders: [SwitcherFolderRecord]? = nil
  var switcherFolders: [SwitcherFolderRecord]? {
    get { _switcherFolders }
    set { MainActor.assumeIsolated { _switcherFolders = newValue; view.model.switcherFolders = (newValue ?? []).map(\.folder) } }
  }
  private var _switcherFeeds: [SwitcherFeedRecord]? = nil
  var switcherFeeds: [SwitcherFeedRecord]? {
    get { _switcherFeeds }
    set { MainActor.assumeIsolated { _switcherFeeds = newValue; view.model.switcherFeeds = (newValue ?? []).map(\.feed) } }
  }
  private var _searchIcon: IconRecord? = nil
  var searchIcon: IconRecord? {
    get { _searchIcon }
    set { MainActor.assumeIsolated { _searchIcon = newValue; view.model.searchIcon = newValue?.icon } }
  }
  private var _composerIcon: IconRecord? = nil
  var composerIcon: IconRecord? {
    get { _composerIcon }
    set { MainActor.assumeIsolated { _composerIcon = newValue; view.model.composerIcon = newValue?.icon } }
  }
  private var _composerAddIcon: IconRecord? = nil
  var composerAddIcon: IconRecord? {
    get { _composerAddIcon }
    set { MainActor.assumeIsolated { _composerAddIcon = newValue; view.model.composerAddIcon = newValue?.icon } }
  }
  private var _composerAddedIcon: IconRecord? = nil
  var composerAddedIcon: IconRecord? {
    get { _composerAddedIcon }
    set { MainActor.assumeIsolated { _composerAddedIcon = newValue; view.model.composerAddedIcon = newValue?.icon } }
  }
  private var _addIcon: IconRecord? = nil
  var addIcon: IconRecord? {
    get { _addIcon }
    set { MainActor.assumeIsolated { _addIcon = newValue; view.model.addIcon = newValue?.icon } }
  }
  private var _addIconColor: Double? = nil
  var addIconColor: Double? {
    get { _addIconColor }
    set { MainActor.assumeIsolated { _addIconColor = newValue; view.model.addIconColor = newValue.flatMap(pagesColor).map { Color(uiColor: $0) } ?? Color.black.opacity(0.85) } }
  }
  private var _minimized: Bool? = nil
  var minimized: Bool? {
    get { _minimized }
    set { MainActor.assumeIsolated { _minimized = newValue; view.model.minimized = newValue ?? false } }
  }
  private var _activeTintColor: Double? = nil
  var activeTintColor: Double? {
    get { _activeTintColor }
    set { MainActor.assumeIsolated { _activeTintColor = newValue; view.model.activeTint = newValue.flatMap(pagesColor).map { Color(uiColor: $0) } ?? .accentColor } }
  }
  private var _searchPlaceholder: String? = nil
  var searchPlaceholder: String? {
    get { _searchPlaceholder }
    set { MainActor.assumeIsolated { _searchPlaceholder = newValue; view.model.searchPlaceholder = newValue ?? "Search" } }
  }
  private var _composerKind: String? = nil
  var composerKind: String? {
    get { _composerKind }
    set { MainActor.assumeIsolated { _composerKind = newValue; view.model.composerKind = newValue.flatMap(ComposerKind.init(rawValue:)) ?? .follow } }
  }
  private var _composerFeeds: [ComposerFeedRecord]? = nil
  var composerFeeds: [ComposerFeedRecord]? {
    get { _composerFeeds }
    set { MainActor.assumeIsolated { _composerFeeds = newValue; view.model.composerFeeds = (newValue ?? []).map(\.feed) } }
  }
  private var _composerFolders: [ComposerFolderRecord]? = nil
  var composerFolders: [ComposerFolderRecord]? {
    get { _composerFolders }
    set { MainActor.assumeIsolated { _composerFolders = newValue; view.model.composerFolders = (newValue ?? []).map(\.folder) } }
  }
  private var _composerStatus: String? = nil
  var composerStatus: String? {
    get { _composerStatus }
    set { MainActor.assumeIsolated { _composerStatus = newValue; view.model.composerStatus = newValue.flatMap(ComposerStatus.init(rawValue:)) ?? .idle } }
  }
  private var _composerMessage: String? = nil
  var composerMessage: String? {
    get { _composerMessage }
    set { MainActor.assumeIsolated { _composerMessage = newValue; view.model.composerMessage = newValue } }
  }
  private var _reader: ReaderRecord? = nil
  var reader: ReaderRecord? {
    get { _reader }
    set { MainActor.assumeIsolated { _reader = newValue; view.model.applyReader(newValue?.state) } }
  }
  var onTabPress: (any Callback<TabPressEvent, Void>)?
  var onSearchActiveChange: (any Callback<SearchActiveChangeEvent, Void>)?
  var onSearchQueryChange: (any Callback<SearchQueryChangeEvent, Void>)?
  var onSearchSubmit: (any Callback<SearchSubmitEvent, Void>)?
  var onComposerActiveChange: (any Callback<ComposerActiveChangeEvent, Void>)?
  var onComposerQueryChange: (any Callback<ComposerQueryChangeEvent, Void>)?
  var onComposerSubmit: (any Callback<ComposerSubmitEvent, Void>)?
  var onSwitcherFolderAction: (any Callback<SwitcherFolderActionEvent, Void>)?
  var onReaderToolPress: (any Callback<ReaderToolPressEvent, Void>)?
  var onReaderFontSizeChange: (any Callback<ReaderFontSizeChangeEvent, Void>)?

  override init() throws {
    try super.init()
    view.onTabPress = { [weak self] event in
      do { try self?.onTabPress?.callSync(TabPressEvent(index: (event["index"] as? NSNumber)?.doubleValue ?? 0)) }
      catch { UIErrorHandler.report(error) }
    }
    view.onSearchActiveChange = { [weak self] event in
      do { try self?.onSearchActiveChange?.callSync(SearchActiveChangeEvent(active: event["active"] as? Bool ?? false)) }
      catch { UIErrorHandler.report(error) }
    }
    view.onSearchQueryChange = { [weak self] event in
      do { try self?.onSearchQueryChange?.callSync(SearchQueryChangeEvent(query: event["query"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onSearchSubmit = { [weak self] event in
      do { try self?.onSearchSubmit?.callSync(SearchSubmitEvent(query: event["query"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onComposerActiveChange = { [weak self] event in
      do { try self?.onComposerActiveChange?.callSync(ComposerActiveChangeEvent(active: event["active"] as? Bool ?? false)) }
      catch { UIErrorHandler.report(error) }
    }
    view.onComposerQueryChange = { [weak self] event in
      do { try self?.onComposerQueryChange?.callSync(ComposerQueryChangeEvent(query: event["query"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onComposerSubmit = { [weak self] event in
      do { try self?.onComposerSubmit?.callSync(ComposerSubmitEvent(feedId: event["feedId"] as? String ?? "", url: event["url"] as? String ?? "", folderId: event["folderId"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onSwitcherFolderAction = { [weak self] event in
      do { try self?.onSwitcherFolderAction?.callSync(SwitcherFolderActionEvent(action: event["action"] as? String ?? "", folderId: event["folderId"] as? String ?? "", name: event["name"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onReaderToolPress = { [weak self] event in
      do { try self?.onReaderToolPress?.callSync(ReaderToolPressEvent(key: event["key"] as? String ?? "")) }
      catch { UIErrorHandler.report(error) }
    }
    view.onReaderFontSizeChange = { [weak self] event in
      do { try self?.onReaderFontSizeChange?.callSync(ReaderFontSizeChangeEvent(size: (event["size"] as? NSNumber)?.doubleValue ?? 0, committed: event["committed"] as? Bool ?? false)) }
      catch { UIErrorHandler.report(error) }
    }
  }
}
