// Lazymc Studio on Android. .github/workflows/android.yml copies this over the MainActivity that
// `tauri android init` generates (src-tauri/gen/android is generated on each build, not kept in git).
package com.lazymc.studio

import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // black behind the status and navigation bars, like the app itself
    window.decorView.setBackgroundColor(Color.BLACK)
    @Suppress("DEPRECATION")
    run {
      window.statusBarColor = Color.BLACK
      window.navigationBarColor = Color.BLACK
    }
    // newer Android draws the page under the system bars: keep it clear of them and of camera cut-outs
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { v, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  // let the intro video start on its own, as it does on the desktop
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.settings.mediaPlaybackRequiresUserGesture = false
  }
}
