package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.net.Uri
import android.webkit.JavascriptInterface

/** Credits, version, privacy policy and links, drawn by assets/about.html. */
fun showAbout(activity: Activity, dark: Boolean, openLink: (Uri) -> Unit, checkUpdate: () -> Unit) {
    showAssetPage(activity, dark, "about.html", "About") { dialog, _ -> AboutBridge(activity, dialog, dark, openLink, checkUpdate) }
}

private class AboutBridge(
    private val activity: Activity,
    private val dialog: Dialog,
    private val dark: Boolean,
    private val openLink: (Uri) -> Unit,
    private val checkUpdate: () -> Unit,
) {
    @JavascriptInterface
    fun dark(): Boolean = dark

    @JavascriptInterface
    fun version(): String = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: ""

    @JavascriptInterface
    fun checkUpdate() = activity.runOnUiThread { checkUpdate.invoke() }

    @JavascriptInterface
    fun close() = activity.runOnUiThread { dialog.dismiss() }

    @JavascriptInterface
    fun open(url: String) = activity.runOnUiThread {
        val link = Uri.parse(url)
        if (link.scheme == "https") openLink(link)
    }
}
