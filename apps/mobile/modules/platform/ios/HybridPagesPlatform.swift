import Foundation
// Nitro binding pattern: https://nitro-ui.com/docs/native-modules.
// Keychain API: https://developer.apple.com/documentation/security/keychain-services
// Preserve the existing Expo SecureStore default account/service representation:
// expo/expo packages/expo-secure-store/ios/SecureStoreModule.swift (SDK 57).
internal import NitroModules
import Security

final class HybridPagesPlatform: HybridPagesPlatformSpec {
  private func query(_ key: String, service: String = "app:no-auth") throws -> [String: Any] {
    guard !key.trimmingCharacters(in: .whitespaces).isEmpty else {
      throw NSError(domain: "Pages.Credentials", code: Int(errSecParam))
    }
    let encoded = Data(key.utf8)
    return [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrGeneric as String: encoded,
      kSecAttrAccount as String: encoded,
    ]
  }

  func getCredential(key: String) throws -> String? {
    // The app used SecureStore without biometric protection. Keep its current and legacy keys.
    for service in ["app:no-auth", "app"] {
      var search = try query(key, service: service)
      search[kSecMatchLimit as String] = kSecMatchLimitOne
      search[kSecReturnData as String] = true
      var result: CFTypeRef?
      let status = SecItemCopyMatching(search as CFDictionary, &result)
      if status == errSecItemNotFound { continue }
      guard status == errSecSuccess else {
        throw NSError(domain: "Pages.Credentials", code: Int(status))
      }
      guard let data = result as? Data, let value = String(data: data, encoding: .utf8) else {
        throw NSError(domain: "Pages.Credentials", code: Int(errSecDecode))
      }
      return value
    }
    return nil
  }

  func setCredential(key: String, value: String) throws {
    let search = try query(key)
    let data = Data(value.utf8)
    var insert = search
    insert[kSecValueData as String] = data
    // Same accessibility class as the existing SecureStore default.
    insert[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlocked
    let status = SecItemAdd(insert as CFDictionary, nil)
    if status == errSecDuplicateItem {
      let update = SecItemUpdate(
        search as CFDictionary,
        [kSecValueData as String: data] as CFDictionary)
      guard update == errSecSuccess else {
        throw NSError(domain: "Pages.Credentials", code: Int(update))
      }
    } else if status != errSecSuccess {
      throw NSError(domain: "Pages.Credentials", code: Int(status))
    }
    let legacyStatus = SecItemDelete(try query(key, service: "app") as CFDictionary)
    guard legacyStatus == errSecSuccess || legacyStatus == errSecItemNotFound else {
      throw NSError(domain: "Pages.Credentials", code: Int(legacyStatus))
    }
  }

  func removeCredential(key: String) throws {
    for service in ["app:no-auth", "app"] {
      let status = SecItemDelete(try query(key, service: service) as CFDictionary)
      guard status == errSecSuccess || status == errSecItemNotFound else {
        throw NSError(domain: "Pages.Credentials", code: Int(status))
      }
    }
  }

  func randomUUID() throws -> String { UUID().uuidString.lowercased() }
}
