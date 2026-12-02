import CryptoKit
// RFC7636 sections4.1,4.2 and AppendixB. SHA256/CSPRNG are platform APIs, never JS Math.random.
import Foundation
import Security

internal enum PagesPKCE {
  static func challenge(_ verifier: String) -> String {
    Data(SHA256.hash(data: Data(verifier.utf8))).base64EncodedString()
      .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }
  static func generate() throws -> PKCE {
    var bytes = [UInt8](repeating: 0, count: 32)
    let status = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
    guard status == errSecSuccess else {
      throw NSError(domain: NSOSStatusErrorDomain, code: Int(status))
    }
    let verifier = Data(bytes).base64EncodedString().replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    return PKCE(state: UUID().uuidString, verifier: verifier, challenge: challenge(verifier))
  }
}
