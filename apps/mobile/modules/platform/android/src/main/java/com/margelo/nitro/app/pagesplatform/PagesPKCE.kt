package com.margelo.nitro.app.pagesplatform
import java.nio.charset.StandardCharsets
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import java.util.UUID
/** RFC7636 section4.1/4.2: 256 random bits, unpadded URL-safe Base64, S256. Android API26+. */
internal object PagesPKCE {
  fun challenge(verifier: String): String = Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray(StandardCharsets.US_ASCII)))
  fun generate(): PKCE {
    val bytes = ByteArray(32); SecureRandom().nextBytes(bytes)
    val verifier = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
    return PKCE(UUID.randomUUID().toString(), verifier, challenge(verifier))
  }
}
