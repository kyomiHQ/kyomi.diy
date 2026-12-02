package com.margelo.nitro.app.pagesplatform
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
/** Public native app ingress; no dependency on pending OAuth state. */
object PagesAppLinks {
 private val lock=Any()
 private var initial:String?=null
 private val pending=mutableListOf<String>()
 private val listeners=mutableMapOf<Long,Callback<(String)->Unit>>()
 private var next=0L
 @JvmStatic fun captureInitial(url:String?){if(url==null)return;synchronized(lock){if(initial==null)initial=url else pending.add(url)}}
 @JvmStatic fun receive(url:String){
  val current=synchronized(lock){listeners.values.toList().also{if(it.isEmpty())pending.add(url)}}
  current.forEach{it.callAndForget(url)}
 }
 internal fun takeInitial():String?=synchronized(lock){initial.also{initial=null}}
 internal fun subscribe(callback:Callback<(String)->Unit>):ListenerSubscription {
  val (id,queued)=synchronized(lock){val id=next++;listeners[id]=callback;id to pending.toList().also{pending.clear()}}
  queued.forEach{callback.callAndForget(it)}
  return ListenerSubscription(Callback.native{synchronized(lock){listeners.remove(id)};Unit})
 }
}
class HybridAppLinks:HybridAppLinksSpec(){
 override fun getInitialURL()=PagesAppLinks.takeInitial()
 override fun addURLListener(callback:Callback<(String)->Unit>)=PagesAppLinks.subscribe(callback)
 companion object:HybridAppLinksSpec.Companion{override fun constructor()=HybridAppLinks()}
}
