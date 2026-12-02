// Read-only upgrade from RN MMKV raw IDs; no removal or mutation of the legacy store.
import Foundation
import MMKV

private final class LegacyValidation: NSObject, MMKVHandler {
  var failed = false
  func onMMKVCRCCheckFail(_ mmapID: String) -> MMKVRecoverStrategic {
    failed = true
    return .onErrorDiscard
  }
  func onMMKVFileLengthError(_ mmapID: String) -> MMKVRecoverStrategic {
    failed = true
    return .onErrorDiscard
  }
}
internal enum LegacyStoreReader {
  private static let lock = NSRecursiveLock()
  static let ids: Set<String> = [
    "recent-articles", "appearance", "reader-position", "reading-progress", "query-cache",
    "session-owner",
  ]
  static func read(id: String, root: String? = nil) throws -> [(String, String)] {
    guard ids.contains(id) else {
      throw NSError(
        domain: "Pages.LegacyStorage", code: 1,
        userInfo: [NSLocalizedDescriptionKey: "Unknown legacy store"])
    }
    // Matches react-native-mmkv HybridMMKVPlatformContext: Documents/mmkv, not a hashed ID.
    guard
      let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first
    else { throw NSError(domain: "Pages.LegacyStorage", code: 2) }
    let path = root ?? documents.appendingPathComponent("mmkv", isDirectory: true).path
    guard MMKV.checkExist(for: id, rootPath: path) else { return [] }
    // Tencent2.4.2 isFileValid uses the obsolete data-file length field and rejects valid v4 files.
    // Scope its actual native CRC/length error callbacks instead; no custom binary parser or repair.
    // Current NitroStorage installs no handler. Do not run concurrently with another handler owner.
    lock.lock()
    defer { lock.unlock() }
    let validation = LegacyValidation()
    MMKV.register(validation)
    defer { MMKV.unregisterHandler() }
    let mode = MMKVMode(rawValue: MMKVMode.singleProcess.rawValue | MMKVMode.readOnly.rawValue)!
    guard
      let storage = MMKV(mmapID: id, cryptKey: nil, rootPath: path, mode: mode, expectedCapacity: 0)
    else { throw NSError(domain: "Pages.LegacyStorage", code: 4) }
    defer { storage.close() }
    let keys = storage.allKeys()
    guard !validation.failed else {
      throw NSError(
        domain: "Pages.LegacyStorage", code: 3,
        userInfo: [NSLocalizedDescriptionKey: "Legacy MMKV failed native integrity checks"])
    }
    return try keys.map { key in
      guard let key = key as? String, let value = storage.string(forKey: key) else {
        throw NSError(
          domain: "Pages.LegacyStorage", code: 5,
          userInfo: [NSLocalizedDescriptionKey: "Legacy AppStorage value is not a string"])
      }
      return (key, value)
    }
  }
}
