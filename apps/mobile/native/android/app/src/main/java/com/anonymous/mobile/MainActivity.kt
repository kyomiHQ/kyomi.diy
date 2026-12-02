package com.anonymous.mobile

import android.content.Intent
import android.os.Bundle
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitro.app.pagesplatform.PagesAppLinks

class MainActivity : NitroActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    PagesAppLinks.captureInitial(intent?.dataString)
    super.onCreate(savedInstanceState)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    intent.dataString?.let(PagesAppLinks::receive)
  }
}
