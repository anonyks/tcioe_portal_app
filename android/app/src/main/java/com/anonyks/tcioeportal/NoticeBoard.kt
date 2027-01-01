package com.anonyks.tcioeportal

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.util.Base64
import java.io.File
import android.widget.Toast
import android.app.Dialog
import android.content.Context
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

/** The page that lists notices is given this address, so it may read the website's public list. */
private const val SITE = "https://tcioe.edu.np/app-notices"

/**
 * The campus's public notices, drawn by assets/notices.html. The last list fetched is kept on
 * the phone, so notices can still be read with no connection.
 */
class NoticeBoard(
    private val activity: Activity,
    private val dark: Boolean,
    private val openFile: (String) -> Unit,
    /** A press on the header or bottom bar: "menu", "alerts", "report" or a portal path. */
    private val go: (String) -> Unit,
) {
    companion object {
        /** The portal's typeface, as the portal page handed it over. */
        fun font(context: Context) = File(context.filesDir, "portal.woff2")

        fun keepFont(context: Context, base64: String) {
            if (base64.length > 700_000) return
            val bytes = runCatching { Base64.decode(base64, Base64.DEFAULT) }.getOrNull() ?: return
            if (String(bytes.copyOf(4), Charsets.US_ASCII) == "wOF2") font(context).writeBytes(bytes)
        }
    }

    private val saved = activity.getSharedPreferences("notices", Context.MODE_PRIVATE)
    private lateinit var dialog: Dialog
    private lateinit var refresh: SwipeRefreshLayout
    private lateinit var page: WebView
    // Whether the list is at its top, which the web view cannot tell: it scrolls inside the page.
    @Volatile private var atTop = true

    fun show() {
        dialog = showAssetPage(activity, dark, "notices.html", "Board", SITE, R.style.Fade, ::pullable) { _, _ -> Bridge() }
    }

    /** Pull down to fetch the notices again, as on the portal's pages. */
    private fun pullable(view: WebView): SwipeRefreshLayout {
        page = view
        refresh = SwipeRefreshLayout(activity)
        refresh.addView(view, ViewGroup.LayoutParams(-1, -1))
        refresh.setOnChildScrollUpCallback { _, _ -> !atTop }
        refresh.setColorSchemeColors(activity.getColor(R.color.refresh_spinner))
        refresh.setProgressBackgroundColorSchemeColor(activity.getColor(R.color.background))
        refresh.setOnRefreshListener {
            page.evaluateJavascript("load()", null)
            // The college website can take a minute; the circle does not spin that long.
            refresh.postDelayed({ refresh.isRefreshing = false }, 12_000)
        }
        return refresh
    }

    fun close() {
        if (::dialog.isInitialized && dialog.isShowing) dialog.dismiss()
    }

    /** Only https college addresses are opened, whatever the feed says. */
    private fun safe(url: String): Boolean {
        val parsed = android.net.Uri.parse(url)
        return parsed.scheme == "https" && isCollegeHost(parsed.host)
    }

    private inner class Bridge {
        @JavascriptInterface
        fun touched(top: Boolean) {
            atTop = top
        }

        @JavascriptInterface
        fun loaded() = activity.runOnUiThread { refresh.isRefreshing = false }

        @JavascriptInterface
        fun saved(): String = saved.getString("list", "") ?: ""

        @JavascriptInterface
        fun save(list: String) = saved.edit().putString("list", list).apply()

        @JavascriptInterface
        fun course(): String = saved.getString("course", "") ?: ""

        @JavascriptInterface
        fun setCourse(code: String) = saved.edit().putString("course", code).apply()

        @JavascriptInterface
        fun dark(): Boolean = dark

        @JavascriptInterface
        fun font(): String =
            font(activity).let { if (it.exists()) Base64.encodeToString(it.readBytes(), Base64.NO_WRAP) else "" }

        @JavascriptInterface
        fun nav(to: String) = activity.runOnUiThread { go(to) }

        @JavascriptInterface
        fun page(url: String) = activity.runOnUiThread {
            if (safe(url)) showReader(activity, dark, "Notice", url, openFile)
        }

        @JavascriptInterface
        fun browser(url: String) = activity.runOnUiThread {
            if (!safe(url)) return@runOnUiThread
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (e: ActivityNotFoundException) {
                Toast.makeText(activity, "No app can open this link", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun file(url: String) = activity.runOnUiThread {
            if (safe(url)) openFile(url)
        }
    }
}
