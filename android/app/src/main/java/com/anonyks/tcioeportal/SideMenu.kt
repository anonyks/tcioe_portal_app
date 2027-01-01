package com.anonyks.tcioeportal

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.util.Base64
import android.view.Window
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.FrameLayout
import org.json.JSONArray
import org.json.JSONObject

/**
 * The app's one side menu, drawn by assets/menu.html. The app draws it itself, so it opens however
 * slow or unreachable the portal is. Its entries are the portal's own, as last seen.
 */
class SideMenu(private val activity: Activity, private val host: Host) {

    /** What the menu needs to know and can ask for. */
    interface Host {
        /** The app's side of the menu: theme, connection, switches and which page is on. */
        fun state(): JSONObject
        fun saved(path: String): Boolean
        fun open(path: String)
        fun switch(name: String)
        fun about()
        fun logOut()
    }

    private val store = activity.getSharedPreferences("menu", Context.MODE_PRIVATE)
    private var showing: Dialog? = null

    /** Draws the switches again, after something outside the menu changed one. */
    fun refresh() {
        redraw?.invoke()
    }

    private var redraw: (() -> Unit)? = null
    // Read by the menu's page from another thread, so it is gathered on the app's own first.
    @Volatile private var snapshot = "{}"

    /**
     * The portal's menu as the page just listed it. Inside a section such as Classroom the portal
     * swaps in that section's own menu, which is kept apart so it never replaces the main one.
     */
    fun remember(json: String) {
        if (json.length > 100_000) return
        val items = runCatching { JSONObject(json).getJSONArray("items") }.getOrNull() ?: return
        val entries = (0 until items.length()).mapNotNull { items.optJSONObject(it) }.filter { it.has("path") }
        if (entries.any { it.optString("path") == "/dashboard" && it.optString("label") == "Home" }) {
            store.edit().putString("main", json).apply()
        } else if (entries.firstOrNull()?.optString("label")?.startsWith("Back") == true) {
            val first = entries.getOrNull(1)?.optString("path").orEmpty()
            val section = "/" + first.removePrefix("/").substringBefore('/')
            if (section.length > 1) store.edit().putString("section", json).putString("sectionAt", section).apply()
        }
    }

    private fun kept(name: String) = store.getString(name, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    private fun data(): String {
        val data = host.state()
        val current = data.optString("current")
        val section = store.getString("sectionAt", null)
        val inside = section != null && (current == section || current.startsWith("$section/"))
        val kept = (if (inside) kept("section") else null) ?: kept("main")
        val items = kept?.optJSONArray("items") ?: firstItems()
        val offline = data.optBoolean("offline")
        for (i in 0 until items.length()) {
            val item = items.getJSONObject(i)
            val path = item.optString("path")
            if (path.isNotEmpty() && offline && !host.saved(path)) item.put("off", true)
        }
        data.put("items", items)
        data.put("title", kept?.optString("title").orEmpty().ifEmpty { "TCIOE" })
        val logo = activity.resources.openRawResource(R.drawable.notify_logo).use { it.readBytes() }
        data.put("logo", "data:image/png;base64," + Base64.encodeToString(logo, Base64.NO_WRAP))
        return data.toString()
    }

    /** Until the portal's menu has been seen once: the pages the app knows by itself. */
    private fun firstItems() = JSONArray(
        listOf(
            "/dashboard" to "Home",
            "/routine" to "Routine",
            "/classroom" to "Classroom",
            "/results" to "Results",
            "/marks" to "Internal and Practical Marks",
        ).map { (path, label) -> JSONObject().put("path", path).put("label", label) }
    )

    @SuppressLint("SetJavaScriptEnabled")
    fun show() {
        if (showing != null || activity.isFinishing) return
        val dialog = Dialog(activity, android.R.style.Theme_Translucent_NoTitleBar)
        val page = WebView(activity)
        page.setBackgroundColor(Color.TRANSPARENT)
        page.settings.javaScriptEnabled = true
        page.addJavascriptInterface(Bridge(dialog, page), "Menu")
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        val frame = FrameLayout(activity)
        frame.addView(page, FrameLayout.LayoutParams(-1, -1))
        fitSystemBars(frame)
        dialog.setContentView(frame)
        redraw = {
            snapshot = data()
            page.evaluateJavascript("draw()", null)
        }
        dialog.setOnDismissListener {
            showing = null
            redraw = null
            page.destroy()
        }
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        showing = dialog
        snapshot = data()
        dialog.show()
        dialog.window?.setLayout(-1, -1)
        darkIconsIfLight(dialog, Look.dark(activity))
        page.loadUrl("file:///android_asset/menu.html")
    }

    private inner class Bridge(private val dialog: Dialog, private val page: WebView) {
        private fun onScreen(work: () -> Unit) = activity.runOnUiThread { if (showing === dialog) work() }

        @JavascriptInterface
        fun data(): String = snapshot

        @JavascriptInterface
        fun close() = onScreen { dialog.dismiss() }

        @JavascriptInterface
        fun open(path: String) = onScreen {
            dialog.dismiss()
            host.open(path)
        }

        @JavascriptInterface
        fun flip(name: String) = onScreen {
            // The lock asks for a fingerprint, which the menu must not sit over.
            if (name == "lock") dialog.dismiss()
            host.switch(name)
            if (name != "lock") page.postDelayed({ if (showing === dialog) redraw?.invoke() }, 150)
        }

        @JavascriptInterface
        fun about() = onScreen {
            dialog.dismiss()
            host.about()
        }

        @JavascriptInterface
        fun logOut() = onScreen {
            dialog.dismiss()
            host.logOut()
        }
    }
}
