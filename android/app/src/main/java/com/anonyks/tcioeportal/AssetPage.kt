package com.anonyks.tcioeportal

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.graphics.Color
import android.os.Build
import android.view.Window
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.WebView
import android.widget.FrameLayout

/** A full-screen dialog showing one of the app's own HTML pages, with [bridge] as `name` in it. */
@SuppressLint("SetJavaScriptEnabled")
fun showAssetPage(activity: Activity, dark: Boolean, asset: String, name: String, bridge: (Dialog, WebView) -> Any): Dialog {
    val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
    val page = WebView(activity)
    page.settings.javaScriptEnabled = true
    page.addJavascriptInterface(bridge(dialog, page), name)
    dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
    // The dialog draws under the system bars on newer Android, so leave room for them.
    val frame = FrameLayout(activity)
    frame.setBackgroundColor(Color.parseColor(if (dark) "#0f1115" else "#f4f5f7"))
    frame.addView(page, FrameLayout.LayoutParams(-1, -1))
    frame.setOnApplyWindowInsetsListener { view, insets ->
        if (Build.VERSION.SDK_INT >= 30) {
            val bars = insets.getInsets(WindowInsets.Type.systemBars())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
        }
        insets
    }
    dialog.setContentView(frame)
    dialog.setOnDismissListener { page.destroy() }
    dialog.show()
    dialog.window?.setLayout(-1, -1)
    if (!dark && Build.VERSION.SDK_INT >= 30) {
        val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
        dialog.window?.insetsController?.setSystemBarsAppearance(light, light)
    }
    page.loadUrl("file:///android_asset/$asset")
    return dialog
}
