package com.anonyks.tcioeportal

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.view.View
import android.view.Window
import android.webkit.WebView
import android.widget.FrameLayout

/** A full-screen dialog showing one of the app's own HTML pages, with [bridge] as `name` in it. */
@SuppressLint("SetJavaScriptEnabled")
fun showAssetPage(
    activity: Activity,
    dark: Boolean,
    asset: String,
    name: String,
    address: String? = null,
    animation: Int = R.style.Sheet,
    wrap: (WebView) -> View = { it },
    bridge: (Dialog, WebView) -> Any,
): Dialog {
    val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
    val page = WebView(activity)
    page.settings.javaScriptEnabled = true
    // The portal's pages show no scrollbar, so the app's own do not either.
    page.isVerticalScrollBarEnabled = false
    page.settings.setSupportZoom(false)
    page.overScrollMode = View.OVER_SCROLL_NEVER
    page.addJavascriptInterface(bridge(dialog, page), name)
    dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
    val frame = FrameLayout(activity)
    frame.setBackgroundColor(screenColor(dark))
    frame.addView(wrap(page), FrameLayout.LayoutParams(-1, -1))
    fitSystemBars(frame)
    dialog.setContentView(frame)
    dialog.setOnDismissListener { page.destroy() }
    dialog.window?.setWindowAnimations(animation)
    dialog.show()
    dialog.window?.setLayout(-1, -1)
    darkIconsIfLight(dialog, dark)
    if (address == null) {
        page.loadUrl("file:///android_asset/$asset")
    } else {
        val html = activity.assets.open(asset).bufferedReader().use { it.readText() }
        page.loadDataWithBaseURL(address, html, "text/html", "utf-8", null)
    }
    return dialog
}
