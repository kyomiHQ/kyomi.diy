import MMKV
import NitroModules

final class HybridLegacyStorage: HybridLegacyStorageSpec {
  func readLegacyStorage(id: String) throws -> [LegacyEntry] {
    try LegacyStoreReader.read(id: id).map { LegacyEntry(key: $0.0, value: $0.1) }
  }
}
