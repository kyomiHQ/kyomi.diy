package com.margelo.nitro.app.pagesplatform
import com.tencent.mmkv.MMKVHandler
import com.tencent.mmkv.MMKVRecoverStrategic
import com.tencent.mmkv.MMKVLogLevel
import com.tencent.mmkv.MMKV
import java.io.File
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction
class HybridLegacyStorage:HybridLegacyStorageSpec() {
 override fun readLegacyStorage(id:String):Array<LegacyEntry> {
  require(id in setOf("recent-articles","appearance","reader-position","reading-progress","query-cache","session-owner")) {"Unknown legacy store"}
  val root=File(PlatformModule.context.filesDir,"mmkv").absolutePath
  if (!MMKV.checkExist(id,root)) return emptyArray()
  // See iOS reader: static isFileValid is wrong for valid v4 stores. Use native error callbacks.
  // Startup-only scoped handler; current NitroStorage installs no competing handler.
  var failed=false
  MMKV.registerHandler(object:MMKVHandler {
   override fun onMMKVCRCCheckFail(id:String):MMKVRecoverStrategic {failed=true;return MMKVRecoverStrategic.OnErrorDiscard}
   override fun onMMKVFileLengthError(id:String):MMKVRecoverStrategic {failed=true;return MMKVRecoverStrategic.OnErrorDiscard}
   override fun wantLogRedirecting()=false
   override fun mmkvLog(level:MMKVLogLevel,file:String,line:Int,function:String,message:String) { /* never redirected: wantLogRedirecting=false */ }
  })
  try {
   val store=MMKV.mmkvWithID(id,MMKV.SINGLE_PROCESS_MODE or MMKV.READ_ONLY_MODE,null,root)
   try {
   val keys=store.allKeys() ?: emptyArray()
   check(!failed) {"Legacy MMKV failed native integrity checks"}
   return keys.map {key ->
    // RN MMKV wrote raw UTF-8 through C++; Java decodeString uses NUL-terminated
    // NewStringUTF. The same MMKV byte payload avoids truncating embedded NUL.
    val bytes = store.decodeBytes(key) ?: error("Legacy AppStorage value is not a string")
    val value = Charsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
      .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(bytes)).toString()
    LegacyEntry(key,value)
   }.toTypedArray()
   } finally {store.close()}
  } finally {MMKV.unregisterHandler()}
 }
 companion object:HybridLegacyStorageSpec.Companion {override fun constructor()=HybridLegacyStorage()}
}
