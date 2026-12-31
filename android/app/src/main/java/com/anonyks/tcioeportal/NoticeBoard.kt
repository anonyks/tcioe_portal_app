package com.anonyks.tcioeportal

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import android.app.Dialog
import android.content.Context
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.WebView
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
    private val openFile: (String) -> Unit,
) {
    private val saved = activity.getSharedPreferences("notices", Context.MODE_PRIVATE)
    private lateinit var dialog: Dialog
    private lateinit var page: WebView

    fun show() {
        dialog = showAssetPage(activity, dark, "notices.html", "Board") { _, view ->
            page = view
            Bridge()
        }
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
