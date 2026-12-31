package com.anonyks.tcioeportal

import android.app.Activity
import android.app.AlertDialog
import android.app.Dialog
import android.graphics.Color
import android.os.Build
import android.view.Window
import android.view.WindowInsets
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.text.DateFormat
import java.util.Date

/**
 * Copies of the pages a student needs with no connection. They hold personal data, so they stay
 * in the app's private storage (never backed up) and are deleted on sign-out.
 */
class SavedPages(private val activity: Activity) {
    private val pages = linkedMapOf(
        "/dashboard" to "Home",
        "/routine" to "Routine",
        "/results" to "Results",
        "/marks" to "Marks",
    )
    private val folder = File(activity.filesDir, "pages")

    private fun file(path: String) = File(folder, path.trim('/') + ".mht")

    fun save(web: WebView, path: String) {
        if (path !in pages) return
        folder.mkdirs()
        web.saveWebArchive(file(path).absolutePath)
    }

    fun clear() {
        folder.listFiles()?.forEach { it.delete() }
    }

    fun choose() {
        val saved = pages.filterKeys { file(it).exists() }.toList()
        if (saved.isEmpty()) {
            Toast.makeText(activity, "No pages saved yet. Open them once while online.", Toast.LENGTH_LONG).show()
            return
        }
        AlertDialog.Builder(activity)
            .setTitle("Saved pages")
            .setItems(saved.map { it.second }.toTypedArray()) { _, index ->
                show(saved[index].first, saved[index].second)
            }
            .show()
    }

    /** Scripts stay off: this is a picture of the page as it was, not the live portal. */
    private fun show(path: String, name: String) {
        val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
        val web = WebView(activity)
        web.settings.javaScriptEnabled = false
        web.settings.allowFileAccess = true
        val time = DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT)
            .format(Date(file(path).lastModified()))
        val title = TextView(activity)
        title.text = "$name, saved $time"
        title.setPadding(36, 24, 36, 8)
        val close = Button(activity)
        close.text = "Close"
        close.setOnClickListener { dialog.dismiss() }
        val content = LinearLayout(activity)
        content.orientation = LinearLayout.VERTICAL
        content.addView(title)
        content.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        content.addView(close, LinearLayout.LayoutParams(-1, -2))
        content.setBackgroundColor(activity.getColor(R.color.background))
        title.setTextColor(if (Color.luminance(activity.getColor(R.color.background)) < 0.4f) Color.WHITE else Color.BLACK)
        content.setOnApplyWindowInsetsListener { view, insets ->
            if (Build.VERSION.SDK_INT >= 30) {
                val bars = insets.getInsets(WindowInsets.Type.systemBars())
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            }
            insets
        }
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        dialog.setContentView(content)
        dialog.setOnDismissListener { web.destroy() }
        dialog.show()
        dialog.window?.setLayout(-1, -1)
        web.loadUrl("file://" + file(path).absolutePath)
    }
}
