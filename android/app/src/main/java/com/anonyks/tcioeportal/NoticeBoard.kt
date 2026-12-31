package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.util.Log
import android.view.Window
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.FrameLayout
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONObject

private const val FEED = "https://exam.tcioe.edu.np/api/notices?scope=all&page=1"

/**
 * The campus's public notices, drawn by assets/notices.html. The last list fetched is kept on
 * the phone, so notices can still be read with no connection.
 */
class NoticeBoard(
    private val activity: Activity,
    private val dark: Boolean,
    private val openPage: (String) -> Unit,
    private val openFile: (String) -> Unit,
) {
    private val saved = activity.getSharedPreferences("notices", Context.MODE_PRIVATE)
    private val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
    private val page = WebView(activity)

    fun show() {
        page.settings.javaScriptEnabled = true
        page.addJavascriptInterface(Bridge(), "Board")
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
        page.loadUrl("file:///android_asset/notices.html")
    }

    /** Only https college addresses are opened, whatever the feed says. */
    private fun safe(url: String): Boolean {
        val parsed = android.net.Uri.parse(url)
        return parsed.scheme == "https" && isCollegeHost(parsed.host)
    }

    private fun fetch() {
        Thread {
            val body = try {
                val connection = URL(FEED).openConnection() as HttpURLConnection
                connection.connectTimeout = 15000
                connection.readTimeout = 15000
                val text = connection.inputStream.bufferedReader().use { it.readText() }
                JSONObject(text).getJSONArray("items")
                text
            } catch (e: Exception) {
                Log.w("NoticeBoard", "could not fetch notices", e)
                null
            }
            if (body != null) saved.edit().putString("feed", body).apply()
            activity.runOnUiThread {
                if (dialog.isShowing) page.evaluateJavascript("refreshed(${body != null})", null)
            }
        }.start()
    }

    private inner class Bridge {
        @JavascriptInterface
        fun saved(): String = saved.getString("feed", "") ?: ""

        @JavascriptInterface
        fun dark(): Boolean = dark

        @JavascriptInterface
        fun load() = fetch()

        @JavascriptInterface
        fun close() = activity.runOnUiThread { dialog.dismiss() }

        @JavascriptInterface
        fun page(url: String) = activity.runOnUiThread {
            if (safe(url)) {
                dialog.dismiss()
                openPage(url)
            }
        }

        @JavascriptInterface
        fun file(url: String) = activity.runOnUiThread {
            if (safe(url)) openFile(url)
        }
    }
}
