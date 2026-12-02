// Nitro binding pattern: https://nitro-ui.com/docs/native-modules
// Protected key material: https://developer.android.com/privacy-and-security/keystore
// Preserve Expo SDK 57 SecureStore's default AES record, key alias and preference keys.
package com.margelo.nitro.app.pagesplatform

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class HybridPagesPlatform : HybridPagesPlatformSpec() {
  private val preferences get() = PlatformModule.context.getSharedPreferences("SecureStore", Context.MODE_PRIVATE)
  private val cipherName = "AES/GCM/NoPadding"
  private val service = "key_v1"
  private val alias get() = "$cipherName:$service:keystoreUnauthenticated"
  private fun keyStore() = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
  private fun recordKey(key: String): String {
    require(key.isNotBlank()) { "Credential key must not be blank" }
    return "$service-$key"
  }

  override fun getCredential(key: String): String? {
    val raw = preferences.getString(recordKey(key), null) ?: preferences.getString(key, null) ?: return null
    val record = JSONObject(raw)
    require(record.getString("scheme") == "aes") { "Unsupported credential encryption scheme" }
    require(!record.optBoolean("requireAuthentication", false)) { "Credential requires biometric authentication" }
    val storedAlias = if (record.optBoolean("usesKeystoreSuffix", false)) alias else "$cipherName:$service"
    val secret = (keyStore().getEntry(storedAlias, null) as? KeyStore.SecretKeyEntry)?.secretKey
      ?: throw IllegalStateException("Credential encryption key is unavailable")
    val tagBits = record.getInt("tlen")
    require(tagBits in 96..128 && tagBits % 8 == 0) { "Invalid credential authentication tag" }
    val cipher = Cipher.getInstance(cipherName)
    cipher.init(Cipher.DECRYPT_MODE, secret, GCMParameterSpec(tagBits, Base64.decode(record.getString("iv"), Base64.NO_WRAP)))
    return String(cipher.doFinal(Base64.decode(record.getString("ct"), Base64.NO_WRAP)), Charsets.UTF_8)
  }

  private fun encryptionKey(): SecretKey {
    val store = keyStore()
    (store.getEntry(alias, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setUserAuthenticationRequired(false).build())
    return generator.generateKey()
  }

  override fun setCredential(key: String, value: String) {
    val target = recordKey(key)
    val cipher = Cipher.getInstance(cipherName)
    cipher.init(Cipher.ENCRYPT_MODE, encryptionKey())
    val ciphertext = cipher.doFinal(value.toByteArray(Charsets.UTF_8))
    val record = JSONObject().put("scheme", "aes").put("ct", Base64.encodeToString(ciphertext, Base64.NO_WRAP))
      .put("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
      .put("tlen", cipher.parameters.getParameterSpec(GCMParameterSpec::class.java).tLen)
      .put("keystoreAlias", service).put("usesKeystoreSuffix", true).put("requireAuthentication", false)
    check(preferences.edit().putString(target, record.toString()).remove(key).commit()) { "Could not persist credential" }
  }

  override fun removeCredential(key: String) {
    check(preferences.edit().remove(recordKey(key)).remove(key).commit()) { "Could not remove credential" }
    // Older SecureStore versions also used the application's default preferences.
    val legacy = PlatformModule.context.getSharedPreferences(PlatformModule.context.packageName + "_preferences", Context.MODE_PRIVATE)
    check(legacy.edit().remove(key).commit()) { "Could not remove legacy credential" }
  }

  override fun randomUUID(): String = UUID.randomUUID().toString()
  companion object : HybridPagesPlatformSpec.Companion {
    override fun constructor() = HybridPagesPlatform()
  }
}
